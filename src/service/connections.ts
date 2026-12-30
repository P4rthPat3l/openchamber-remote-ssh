import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client, utils, type AuthenticationType, type AuthHandlerMiddleware, type ParsedKey, type ServerHostKeyAlgorithm, type SFTPWrapper } from 'ssh2';
import type { Connection, StoredServer, TypedSecret } from '../contract.ts';
import { messageOf, ServiceError } from './errors.ts';
import { announceOutput, announceState, warn } from './events.ts';
import { clearSecret, readSecret, storeSecret } from './secrets.ts';
import { expandHome, needsPassphrase } from './ssh-config.ts';
import { changeServers, findServer, isSameTarget, readServers } from './store.ts';
import { endOf, openShell, type Shell } from './terminal.ts';
import { agentSocketPath, canReachAgent, CancellableAgent } from './agent.ts';

export const NOT_SAVED = 'The password or passphrase was not saved, because the system keyring did not take it. You will be asked for it when you connect.';
export const NOT_DELETED = 'The password or passphrase could not be deleted from the system keyring. Delete it in your system\'s password app.';

export const AGENT_UNAVAILABLE_MESSAGE = 'The SSH agent is not running, or it cannot be reached. Start it and load your key, or choose Private key in Edit server.';
export const agentRefusedMessage = (host: string, user: string) => `${host} did not accept any key from the SSH agent for the user ${user}. Load the right key in the agent, or choose Private key in Edit server.`;
const agentSignMessage = (host: string) => `The SSH agent did not sign with the key for ${host}. Try again, or choose Private key in Edit server.`;
const AUTH_NOUN = { key: 'the key', password: 'the password', agent: 'the agent key' } as const;
export const secondStepMessage = (host: string, auth: StoredServer['auth']) => `${host} asks for something besides ${AUTH_NOUN[auth]}, such as a second code.`;

export type Entry = {
  connection: Connection;
  /** The client that is connecting or connected. Work of any other client is ignored. */
  client: Client | null;
  /** The local agent requests of that attempt, if it uses SSH agent. */
  agent: CancellableAgent | null;
  /** Aborts when that client is given up, also before it has closed. */
  closing: AbortController;
  shell: Shell | null;
  /** The channel for files, opened on first use. */
  sftp: Promise<SFTPWrapper> | null;
  /** The kind of the key that the open trust question is about. */
  keyType: string | null;
  /** What the user typed for this attempt. It outlives the trust question. */
  typed: TypedSecret | null;
};

const entries = new Map<string, Entry>();

export function entryOf(id: string): Entry {
  const entry = entries.get(id) ?? { connection: { status: 'idle' }, client: null, agent: null, closing: new AbortController(), shell: null, sftp: null, keyType: null, typed: null };
  entries.set(id, entry);
  return entry;
}

function settle(entry: Entry, connection: Connection) {
  // Retire the attempt before callbacks from the old client or agent can run.
  const { client, agent } = entry;
  entry.client = null;
  entry.agent = null;
  entry.sftp = null;
  entry.closing.abort();
  client?.end();
  agent?.close();
  if (connection.status !== 'trust') entry.typed = null;
  entry.connection = connection;
  announceState();
}

/** Starts connecting and answers at once. A server that is connecting or connected is left alone. */
export function connect(id: string, typed: TypedSecret | null): void {
  const server = findServer(id);
  const entry = entryOf(id);
  if (entry.client) return;
  const client = new Client();
  const usableTyped = server.auth === 'agent' ? null : typed;
  entry.client = client;
  entry.agent = null;
  entry.closing = new AbortController();
  entry.shell = null;
  entry.typed = usableTyped;
  entry.connection = { status: 'connecting' };
  announceState();
  const isCurrent = () => entry.client === client;
  const stop = (connection: Connection) => {
    if (isCurrent()) settle(entry, connection);
  };
  const fail = (title: string, message: string) => stop({ status: 'failed', title, message });
  const onRefused: OnRefused = (reason) => {
    if (reason === 'not allowed') fail('Could not sign in', `${server.host} does not allow signing in with a password. Choose Private key in Edit server.`);
    else if (reason === 'more asked') fail('This sign-in is not supported yet', secondStepMessage(server.host, server.auth));
    else if (server.auth === 'password') stop({ status: 'secret', isWrong: true });
    else if (server.auth === 'key') fail('Could not sign in', `${server.host} refused the key ${server.keyPath} for the user ${server.user}.`);
    else fail('Could not sign in', agentRefusedMessage(server.host, server.user));
  };
  const drop = (error?: Error) => {
    if (entry.connection.status === 'connected') stop({ status: 'ended', reason: 'lost', at: Date.now() });
    else fail(...explain(error ?? new Error('The server closed the connection.'), server));
  };

  client.on('error', drop);
  client.on('close', () => drop());
  client.on('ready', async () => {
    // Without this the system holds a single key press back for about 40 ms.
    client.setNoDelay(true);
    try {
      const shell = await openShell(client, server.folder, (changed) => announceOutput(id, endOf(changed)));
      if (!isCurrent()) return;
      let hasExited = false;
      shell.channel.on('exit', () => {
        hasExited = true;
      });
      shell.channel.on('close', () => stop({ status: 'ended', reason: hasExited ? 'exit' : 'lost', at: Date.now() }));
      entry.shell = shell;
      entry.typed = null;
      entry.connection = { status: 'connected' };
      announceState();
    } catch (error) {
      fail('Could not open a terminal', `${server.host} did not start a terminal for the user ${server.user}. ${messageOf(error)}`);
      return;
    }
    if (usableTyped) await keepTyped(server, usableTyped).catch(() => warn(NOT_SAVED));
  });

  void (async () => {
    const getSecret = async () => usableTyped?.value ?? (server.hasSecret ? await readSecret(id) : null);
    let authHandler: AuthHandlerMiddleware;
    if (server.auth === 'agent') {
      const socketPath = agentSocketPath();
      if (!socketPath) return fail('Could not use the SSH agent', AGENT_UNAVAILABLE_MESSAGE);
      const isReachable = await canReachAgent(socketPath);
      if (!isCurrent()) return;
      if (!isReachable) return fail('Could not use the SSH agent', AGENT_UNAVAILABLE_MESSAGE);
      const agent = new CancellableAgent(socketPath);
      entry.agent = agent;
      authHandler = signInWithAgent(server.user, agent, onRefused);
    } else if (server.auth === 'password') {
      const password = await getSecret();
      if (password === null) return stop({ status: 'secret', isWrong: false });
      authHandler = signInWithPassword(server.user, password, onRefused);
    } else {
      const content = await readFile(expandHome(server.keyPath)).catch(() => null);
      if (!content) return fail('Could not read the key', `There is no readable key at ${server.keyPath}. Choose another one in Edit server.`);
      const passphrase = needsPassphrase(content) ? await getSecret() : undefined;
      if (passphrase === null) return stop({ status: 'secret', isWrong: false });
      const key = utils.parseKey(content, passphrase);
      if (key instanceof Error && passphrase !== undefined) return stop({ status: 'secret', isWrong: true });
      if (key instanceof Error || !key.isPrivateKey()) return fail('Could not read the key', `${server.keyPath} cannot be used. Choose a private key in Edit server.`);
      authHandler = signInWithKey(server.user, key, onRefused);
    }
    if (!isCurrent()) return;
    client.connect({
      host: server.host,
      port: server.port,
      username: server.user,
      authHandler,
      readyTimeout: 20_000,
      keepaliveInterval: 15_000,
      keepaliveCountMax: 3,
      algorithms: { serverHostKey: hostKeyOrder(server.trust?.type) },
      hostVerifier: (key: Buffer) => {
        const fingerprint = `SHA256:${createHash('sha256').update(key).digest('base64').replace(/=+$/, '')}`;
        if (server.trust?.fingerprint === fingerprint) return true;
        // Refused for now, before anything secret is sent. Trusting it connects again.
        if (isCurrent()) {
          entry.keyType = key.subarray(4, 4 + key.readUInt32BE(0)).toString('latin1');
          stop({ status: 'trust', fingerprint, trusted: server.trust && { fingerprint: server.trust.fingerprint, at: server.trust.at } });
        }
        return false;
      },
    });
  })().catch((error) => fail(...explain(error, server)));
}

/** Saves what the server accepted, or forgets the old one when Save was unticked. */
async function keepTyped(server: StoredServer, { value, isSaved }: TypedSecret): Promise<void> {
  const { id, name } = server;
  if (!isSaved && !server.hasSecret) return;
  const isDone = isSaved ? await storeSecret(id, name, value) : await clearSecret(id);
  if (!isDone) warn(isSaved ? NOT_SAVED : NOT_DELETED);
  // The keyring can take seconds, and the server may be edited or removed meanwhile.
  const now = readServers().find((candidate) => candidate.id === id);
  if (!now || !isSameTarget(now, server)) {
    if (!now?.hasSecret) await clearSecret(id);
    return;
  }
  await changeServers((servers) => servers.map((candidate) => (candidate.id === id ? { ...candidate, hasSecret: isSaved && isDone } : candidate)));
  announceState();
}

/** Ends the attempt. `more asked` when the server wants something other than the key or password. */
export type OnRefused = (reason: 'wrong' | 'more asked' | 'not allowed') => void;

export function signInWithKey(username: string, key: ParsedKey, onRefused: OnRefused): AuthHandlerMiddleware {
  let isOffered = false;
  return (_left, isPartial, next) => {
    if (isOffered) return onRefused(isPartial ? 'more asked' : 'wrong');
    isOffered = true;
    next({ type: 'publickey', username, key });
  };
}

export function signInWithAgent(username: string, agent: CancellableAgent, onRefused: OnRefused): AuthHandlerMiddleware {
  let isOffered = false;
  return (_left, isPartial, next) => {
    if (isOffered) return onRefused(isPartial ? 'more asked' : 'wrong');
    isOffered = true;
    next({ type: 'agent', username, agent });
  };
}

/** Sends the password once, and never in answer to another question. */
export function signInWithPassword(username: string, password: string, onRefused: OnRefused): AuthHandlerMiddleware {
  const methods: AuthenticationType[] = ['password', 'keyboard-interactive'];
  let isAnswered = false;
  return (left, isPartial, next) => {
    const method = methods.shift();
    if (method === 'password') return next({ type: 'password', username, password });
    // A server that still offers `password` has checked this one and refused it. Others only ask by question.
    if (isPartial) return onRefused('more asked');
    if (!method || left.includes('password')) return onRefused('wrong');
    if (!left.includes('keyboard-interactive')) return onRefused('not allowed');
    next({
      type: 'keyboard-interactive',
      username,
      prompt: (_name, _instructions, _language, questions, answer) => {
        const [question] = questions;
        // A round without a question only shows a text.
        if (!question) return answer([]);
        // A one-time password is a code, and its question names it before the colon.
        if (questions.length > 1 || question.echo || isAnswered || !/\bpassword:\s*$/i.test(question.prompt)) return onRefused('more asked');
        isAnswered = true;
        answer([password]);
      },
    });
  };
}

const HOST_KEYS: ServerHostKeyAlgorithm[] = ['ssh-ed25519', 'ecdsa-sha2-nistp256', 'ecdsa-sha2-nistp384', 'ecdsa-sha2-nistp521', 'rsa-sha2-512', 'rsa-sha2-256', 'ssh-rsa'];

/** Asks for the trusted kind of key first, or a key that was added to the server would look like a changed one. */
export function hostKeyOrder(trusted: string | undefined): ServerHostKeyAlgorithm[] {
  const isTrusted = (name: string) => name === trusted || (trusted === 'ssh-rsa' && name.startsWith('rsa-'));
  return [...HOST_KEYS.filter(isTrusted), ...HOST_KEYS.filter((name) => !isTrusted(name))];
}

export async function trust(id: string, fingerprint: string): Promise<void> {
  const entry = entryOf(id);
  const { connection, keyType, typed } = entry;
  if (connection.status !== 'trust' || connection.fingerprint !== fingerprint || !keyType) {
    throw new ServiceError('STALE', 'This question is no longer open. Connect again.');
  }
  // Closed before the first wait, so a second answer finds no question.
  entry.connection = { status: 'idle' };
  await changeServers((servers) => servers.map((server) => (server.id === id ? { ...server, trust: { type: keyType, fingerprint, at: Date.now() } } : server)));
  connect(id, typed);
}

/** Also cancels an attempt or a question, or clears what is left of the last session. */
export function disconnect(id: string): void {
  const entry = entryOf(id);
  settle(entry, { status: 'idle' });
  entry.shell = null;
}

export function forgetConnection(id: string): void {
  disconnect(id);
  entries.delete(id);
}

export function shellOf(id: string, shellId: string): Shell {
  const { shell } = entryOf(id);
  if (shell?.id !== shellId) throw new ServiceError('STALE', 'This terminal has ended.');
  return shell;
}

/** The output of an ended shell can still be read, but nothing can be sent to it. */
export function openShellOf(id: string, shellId: string): Shell {
  if (entryOf(id).connection.status !== 'connected') throw new ServiceError('STALE', 'This terminal has ended.');
  return shellOf(id, shellId);
}

export function explain(error: Error & { level?: string; code?: string }, { host, port, user, auth }: Pick<StoredServer, 'host' | 'port' | 'user' | 'auth'>): [title: string, message: string] {
  if (error.level === 'agent') return ['Could not use the SSH agent', agentSignMessage(host)];
  if (auth === 'agent' && /^Too many authentication failures$/i.test(error.message)) return ['Could not sign in', agentRefusedMessage(host, user)];
  if (error.code === 'ENOTFOUND' || error.code === 'EAI_AGAIN') {
    return ['Could not find the server', `No server is known as ${host}. Check the spelling and your network.`];
  }
  if (error.level === 'client-timeout' || error.level === 'client-socket') {
    return ['Could not reach the server', `${host} did not answer on port ${port}. Check the address, your network and any VPN.`];
  }
  return ['Could not connect', `${host} and this computer could not agree on a connection. ${error.message}`];
}
