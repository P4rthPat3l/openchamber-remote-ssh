import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client, type AuthenticationType, type AuthHandlerMiddleware, type ClientChannel, type ParsedKey, type ServerHostKeyAlgorithm, type SFTPWrapper } from 'ssh2';
import { jumpIdentityOf, jumpInfoOf, type Connection, type JumpInfo, type StoredServer, type TypedSecret } from '../contract.ts';
import { agentSocketPath, canReachAgent, CancellableAgent } from './agent.ts';
import { messageOf, ServiceError } from './errors.ts';
import { announceOutput, announceState, warn } from './events.ts';
import {
  jumpAgentFailure,
  jumpAgentRefused,
  jumpAgentUnavailable,
  jumpChangedFingerprint,
  jumpClosed,
  jumpClosedBeforeTerminal,
  jumpKeyMissing,
  jumpKeyRefused,
  jumpKeyUnusable,
  jumpMissing,
  jumpNotAllowed,
  jumpNotTrusted,
  jumpSecondStep,
  jumpTimedOut,
  jumpUnavailable,
  jumpUnreachable,
  readJumpRecord,
} from './jump.ts';
import { needsPassphrase, parsePrivateKey } from './keys.ts';
import { clearSecret, readSecret, storeSecret } from './secrets.ts';
import { acquireServerChange, tryServerChange } from './server-lock.ts';
import { expandHome } from './ssh-config.ts';
import { changeServers, findServer, isSameTarget, readServers } from './store.ts';
import { endOf, openShell, type Shell } from './terminal.ts';

export const NOT_SAVED = 'The password or passphrase was not saved, because the system keyring did not take it. You will be asked for it when you connect.';
export const NOT_DELETED = 'The password or passphrase could not be deleted from the system keyring. Delete it in your system\'s password app.';

export const AGENT_UNAVAILABLE_MESSAGE = 'The SSH agent is not running, or it cannot be reached. Start it and load your key, or choose Private key in Edit server.';
export const agentRefusedMessage = (host: string, user: string) => `${host} did not accept any key from the SSH agent for the user ${user}. Load the right key in the agent, or choose Private key in Edit server.`;
const agentSignMessage = (host: string) => `The SSH agent did not sign with the key for ${host}. Try again, or choose Private key in Edit server.`;
const AUTH_NOUN = { key: 'the key', password: 'the password', agent: 'the agent key' } as const;
export const secondStepMessage = (host: string, auth: StoredServer['auth']) => `${host} asks for something besides ${AUTH_NOUN[auth]}, such as a second code.`;

const NETWORK_TIMEOUT = 20_000;

type ConnectionUpdate = Exclude<Connection, { status: 'secret' }> | { status: 'secret'; isWrong: boolean; jump?: JumpInfo };

export type Entry = {
  connection: Connection;
  /** The attempt or connected session that owns the current client. */
  attempt: symbol | null;
  /** The client that is connecting or connected. Work of any other client is ignored. */
  client: Client | null;
  /** The local agent requests of that attempt, if it uses SSH agent. */
  agent: CancellableAgent | null;
  /** The jump connection of the target attempt or session. */
  jumpClient: Client | null;
  jumpChannel: ClientChannel | null;
  jumpAgent: CancellableAgent | null;
  /** Aborts when that attempt is given up, also before it has closed. */
  closing: AbortController;
  shell: Shell | null;
  /** The channel for files, opened on first use. */
  sftp: Promise<SFTPWrapper> | null;
  /** The kind of the key that the open trust question is about. */
  keyType: string | null;
  /** What the user typed for the target, and the revision it was accepted at. */
  typed: TypedSecret | null;
  typedRevision: number | null;
  /** What the user typed for the jump host, and the identity it belongs to. */
  jumpTyped: TypedSecret | null;
  jumpTypedIdentity: string | null;
  /** The current secret question's challenge and jump identity. */
  challenge: string | null;
  jumpPromptIdentity: string | null;
  networkTimer: NodeJS.Timeout | null;
  /** Automatic reconnect after a lost connection. */
  reconnectWanted: boolean;
  reconnectAt: number | null;
  reconnectAttempt: number;
  reconnectTimer: NodeJS.Timeout | null;
  /** The panel has an unsaved file for this server, so automatic reconnecting waits. */
  reconnectHold: boolean;
};

const entries = new Map<string, Entry>();

export function entryOf(id: string): Entry {
  const entry = entries.get(id) ?? {
    connection: { status: 'idle' },
    attempt: null,
    client: null,
    agent: null,
    jumpClient: null,
    jumpChannel: null,
    jumpAgent: null,
    closing: new AbortController(),
    shell: null,
    sftp: null,
    keyType: null,
    typed: null,
    typedRevision: null,
    jumpTyped: null,
    jumpTypedIdentity: null,
    challenge: null,
    jumpPromptIdentity: null,
    networkTimer: null,
    reconnectWanted: false,
    reconnectAt: null,
    reconnectAttempt: 0,
    reconnectTimer: null,
    reconnectHold: false,
  };
  entries.set(id, entry);
  return entry;
}

function clearReconnect(entry: Entry) {
  if (entry.reconnectTimer) {
    clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = null;
  }
  entry.reconnectWanted = false;
  entry.reconnectAt = null;
  entry.reconnectAttempt = 0;
}

function settle(entry: Entry, connection: ConnectionUpdate) {
  // Retire the attempt before callbacks from the old client or agents can run.
  const { client, agent, jumpClient, jumpChannel, jumpAgent } = entry;
  entry.attempt = null;
  entry.client = null;
  entry.agent = null;
  entry.jumpClient = null;
  entry.jumpChannel = null;
  entry.jumpAgent = null;
  entry.sftp = null;
  entry.challenge = null;
  entry.jumpPromptIdentity = null;
  if (entry.networkTimer) {
    clearTimeout(entry.networkTimer);
    entry.networkTimer = null;
  }
  if (entry.reconnectTimer) {
    clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = null;
  }
  entry.closing.abort();
  client?.end();
  agent?.close();
  jumpChannel?.close();
  jumpClient?.end();
  jumpAgent?.close();
  if (connection.status === 'secret') {
    if (connection.jump) {
      entry.jumpTyped = null;
      entry.jumpTypedIdentity = null;
    } else {
      entry.typed = null;
      entry.typedRevision = null;
    }
  } else if (connection.status !== 'trust') {
    entry.typed = null;
    entry.typedRevision = null;
    entry.jumpTyped = null;
    entry.jumpTypedIdentity = null;
  }
  const next: Connection = connection.status === 'secret' ? { ...connection, challenge: randomUUID() } : connection;
  entry.challenge = next.status === 'secret' ? next.challenge : null;
  entry.jumpPromptIdentity = next.status === 'secret' && next.jump ? jumpIdentityOf(next.jump) : null;
  entry.connection = next;
  announceState();
}

function scheduleReconnect(id: string) {
  const entry = entryOf(id);
  if (entry.reconnectTimer) return;
  const at = entry.reconnectAt ?? Date.now();
  entry.reconnectAt = at;
  if (entry.reconnectHold) {
    if (entry.connection.status === 'reconnecting' || (entry.connection.status === 'connecting' && entry.connection.isReconnecting) || entry.connection.status === 'failed') {
      entry.connection = { status: 'ended', reason: 'lost', at };
      announceState();
    }
    return;
  }
  const attempt = entry.reconnectAttempt + 1;
  entry.reconnectAttempt = attempt;
  entry.connection = { status: 'reconnecting', at, attempt };
  announceState();
  const delay = Math.min(30_000, 1000 * 2 ** Math.min(attempt - 1, 5));
  entry.reconnectTimer = setTimeout(() => {
    entry.reconnectTimer = null;
    const latest = entryOf(id);
    if (!latest.reconnectWanted || latest.reconnectHold || latest.connection.status !== 'reconnecting') return;
    try {
      startAttempt(id, true);
    } catch (error) {
      clearReconnect(latest);
      settle(latest, { status: 'failed', title: 'Could not reconnect', message: messageOf(error) });
    }
  }, delay);
}

type JumpCredential =
  | { auth: 'password'; password: string }
  | { auth: 'key'; key: ParsedKey }
  | { auth: 'agent'; agent: CancellableAgent };

/** Starts connecting and answers at once. A server that is connecting or connected is left alone. */
export function connect(id: string, typed: TypedSecret | null, challenge: string | null = null): void {
  const entry = entryOf(id);
  const currentPrompt = entry.connection.status === 'secret' ? entry.connection : null;
  if (challenge !== null && (!currentPrompt || currentPrompt.challenge !== challenge)) {
    throw new ServiceError('STALE', 'This sign-in question has changed. Try again.');
  }
  if (challenge === null && typed !== null && currentPrompt) {
    throw new ServiceError('STALE', 'This sign-in question has changed. Try again.');
  }
  if (entry.attempt !== null) return;
  clearReconnect(entry);
  const server = findServer(id);
  const prompt = currentPrompt;
  if (typed !== null) {
    if (prompt?.jump) {
      const jump = readServers().find((candidate) => candidate.id === prompt.jump?.id) ?? null;
      const promptIdentity = entry.jumpPromptIdentity ?? jumpIdentityOf(prompt.jump);
      if (!jump || jumpIdentityOf(jump) !== promptIdentity) {
        entry.jumpTyped = null;
        entry.jumpTypedIdentity = null;
        startAttempt(id);
        return;
      }
      entry.jumpTyped = typed;
      entry.jumpTypedIdentity = jumpIdentityOf(jump);
    } else if (server.auth !== 'agent') {
      entry.typed = typed;
      entry.typedRevision = server.secretRevision;
    }
  } else if (challenge === null && prompt === null && entry.connection.status !== 'trust') {
    entry.typed = null;
    entry.typedRevision = null;
    entry.jumpTyped = null;
    entry.jumpTypedIdentity = null;
  }
  startAttempt(id);
}

function startAttempt(id: string, isReconnect = false) {
  const server = findServer(id);
  const entry = entryOf(id);
  if (entry.attempt !== null) return;
  if (!isReconnect) clearReconnect(entry);
  if (entry.reconnectTimer) {
    clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = null;
  }
  const attempt = Symbol();
  entry.attempt = attempt;
  entry.client = null;
  entry.agent = null;
  entry.jumpClient = null;
  entry.jumpChannel = null;
  entry.jumpAgent = null;
  entry.closing = new AbortController();
  if (!isReconnect) entry.shell = null;
  entry.challenge = null;
  entry.jumpPromptIdentity = null;
  entry.connection = isReconnect ? { status: 'connecting', isReconnecting: true } : { status: 'connecting' };
  announceState();

  const isCurrent = () => entry.attempt === attempt;
  const stop = (connection: ConnectionUpdate, keepShell = false) => {
    if (!isCurrent()) return;
    if (isReconnect && !keepShell) {
      entry.shell = null;
      clearReconnect(entry);
    }
    settle(entry, connection);
  };
  const fail = (title: string, message: string, isRetriable = false) => {
    if (isReconnect && isRetriable) {
      stop({ status: 'failed', title, message }, true);
      scheduleReconnect(id);
      return;
    }
    stop({ status: 'failed', title, message });
  };
  const failPair = ([title, message]: [title: string, message: string], isRetriable = false) => fail(title, message, isRetriable);
  const clearTimer = () => {
    if (entry.networkTimer) {
      clearTimeout(entry.networkTimer);
      entry.networkTimer = null;
    }
  };
  let phase: 'jump' | 'channel' | 'target' | 'shell' = 'target';
  let jumpSnapshot: StoredServer | null = null;

  const onTargetRefused: OnRefused = (reason) => {
    if (!isCurrent()) return;
    if (reason === 'not allowed') fail('Could not sign in', `${server.host} does not allow signing in with a password. Choose Private key in Edit server.`);
    else if (reason === 'more asked') fail('This sign-in is not supported yet', secondStepMessage(server.host, server.auth));
    else if (server.auth === 'password') stop({ status: 'secret', isWrong: true });
    else if (server.auth === 'key') fail('Could not sign in', `${server.host} refused the key ${server.keyPath} for the user ${server.user}.`);
    else fail('Could not sign in', agentRefusedMessage(server.host, server.user));
  };
  const onJumpRefused: OnRefused = (reason) => {
    if (!isCurrent() || !jumpSnapshot) return;
    const jump = jumpSnapshot;
    if (reason === 'not allowed') failPair(jumpNotAllowed(jump));
    else if (reason === 'more asked') failPair(jumpSecondStep(jump));
    else if (jump.auth === 'password') stop({ status: 'secret', isWrong: true, jump: jumpInfoOf(jump) });
    else if (jump.auth === 'key') failPair(jumpKeyRefused(jump));
    else failPair(jumpAgentRefused(jump));
  };
  const jumpGone = (error?: Error & { code?: string; level?: string }, isMismatch = false) => {
    if (!isCurrent() || !jumpSnapshot) return;
    if (entry.connection.status === 'connected') {
      const at = Date.now();
      entry.reconnectWanted = true;
      entry.reconnectAt = at;
      entry.reconnectAttempt = 0;
      stop({ status: 'ended', reason: 'lost', at }, true);
      scheduleReconnect(id);
      return;
    }
    if (isMismatch) {
      failPair(jumpChangedFingerprint(jumpSnapshot));
      return;
    }
    if (phase === 'shell') {
      failPair(jumpClosedBeforeTerminal(jumpSnapshot), true);
      return;
    }
    if (error?.level === 'agent') {
      failPair(jumpAgentFailure(jumpSnapshot));
      return;
    }
    if (error) failPair(jumpUnreachable(error, jumpSnapshot), true);
    else failPair(jumpClosed(jumpSnapshot), true);
  };
  const targetGone = (error?: Error & { code?: string; level?: string }) => {
    if (!isCurrent()) return;
    if (entry.connection.status === 'connected') {
      const at = Date.now();
      entry.reconnectWanted = true;
      entry.reconnectAt = at;
      entry.reconnectAttempt = 0;
      stop({ status: 'ended', reason: 'lost', at }, true);
      scheduleReconnect(id);
      return;
    }
    if (phase === 'shell') {
      fail(
        'Could not open a terminal',
        `${server.host} did not start a terminal for the user ${server.user}. ${messageOf(error ?? new Error('The server closed the connection.'))}`,
        true,
      );
      return;
    }
    failPair(explain(error ?? new Error('The server closed the connection.'), server), true);
  };
  const failTimeout = () => {
    if (!isCurrent()) return;
    if (phase === 'shell') {
      fail('Could not open a terminal', `${server.host} did not start a terminal in time.`, true);
    } else if ((phase === 'jump' || phase === 'channel') && jumpSnapshot) {
      failPair(jumpTimedOut(jumpSnapshot), true);
    } else {
      fail('Could not reach the server', `${server.host} did not answer on port ${server.port}. Check the address, your network and any VPN.`, true);
    }
  };

  void (async () => {
    let jump: StoredServer | null = null;
    let jumpCredential: JumpCredential | null = null;
    let targetAuthHandler: AuthHandlerMiddleware | null = null;
    for (;;) {
      jump = null;
      jumpCredential = null;
      if (server.jumpId !== null) {
        for (;;) {
          let read;
          try {
            read = await readJumpRecord(server.jumpId, {
              signal: entry.closing.signal,
              secretTimeoutMs: 3000,
              typedIdentity: entry.jumpTyped && entry.jumpTypedIdentity ? entry.jumpTypedIdentity : null,
            });
          } catch (error) {
            if (!isCurrent()) return;
            return fail('Could not use the jump host', `The jump host could not be read. ${messageOf(error)}`);
          }
          if (!isCurrent()) return;
          const found = read.jump;
          if (!found) return failPair(jumpMissing());
          if (found.id === server.id || found.jumpId !== null) return failPair(jumpUnavailable(found));
          if (found.trust === null) return failPair(jumpNotTrusted(found));
          const usedAsJump = readServers().some((candidate) => candidate.id !== server.id && candidate.jumpId === server.id);
          if (usedAsJump) return fail('Could not use the jump host', 'This server is used as a jump host, so it cannot use another jump host.');
          const latest = readServers().find((candidate) => candidate.id === server.jumpId) ?? null;
          if (!latest || jumpIdentityOf(latest) !== jumpIdentityOf(found)) continue;
          jump = found;
          jumpSnapshot = found;
          const identity = jumpIdentityOf(found);
          if (entry.jumpTyped && entry.jumpTypedIdentity !== identity) {
            entry.jumpTyped = null;
            entry.jumpTypedIdentity = null;
          }
          if (found.auth === 'password') {
            const password = entry.jumpTyped?.value ?? read.secret;
            if (password === null) {
              return stop({ status: 'secret', isWrong: false, jump: jumpInfoOf(found) });
            }
            jumpCredential = { auth: 'password', password };
          } else if (found.auth === 'key') {
            const content = await readFile(expandHome(found.keyPath)).catch(() => null);
            if (!isCurrent()) return;
            if (!content) return failPair(jumpKeyMissing(found));
            let key: ParsedKey | Error;
            if (needsPassphrase(content)) {
              const passphrase = entry.jumpTyped?.value ?? read.secret;
              if (passphrase === null) {
                return stop({ status: 'secret', isWrong: false, jump: jumpInfoOf(found) });
              }
              key = await parsePrivateKey(content, passphrase);
              if (!isCurrent()) return;
              if (key instanceof Error || !key.isPrivateKey()) {
                return stop({ status: 'secret', isWrong: true, jump: jumpInfoOf(found) });
              }
            } else {
              key = await parsePrivateKey(content);
              if (!isCurrent()) return;
              if (key instanceof Error || !key.isPrivateKey()) return failPair(jumpKeyUnusable(found));
            }
            jumpCredential = { auth: 'key', key };
          } else {
            const socketPath = agentSocketPath();
            if (!socketPath) return failPair(jumpAgentUnavailable(found));
            const isReachable = await canReachAgent(socketPath);
            if (!isCurrent()) return;
            if (!isReachable) return failPair(jumpAgentUnavailable(found));
            const agent = new CancellableAgent(socketPath);
            entry.jumpAgent = agent;
            jumpCredential = { auth: 'agent', agent };
          }
          const stillCurrent = readServers().find((candidate) => candidate.id === server.jumpId) ?? null;
          if (!stillCurrent || jumpIdentityOf(stillCurrent) !== identity) {
            if (jumpCredential.auth === 'agent') {
              entry.jumpAgent = null;
              jumpCredential.agent.close();
            }
            jump = null;
            jumpCredential = null;
            continue;
          }
          break;
        }
      }

      let targetAgent: CancellableAgent | null = null;
      if (server.auth === 'agent') {
        const socketPath = agentSocketPath();
        if (!socketPath) return fail('Could not use the SSH agent', AGENT_UNAVAILABLE_MESSAGE);
        const isReachable = await canReachAgent(socketPath);
        if (!isCurrent()) return;
        if (!isReachable) return fail('Could not use the SSH agent', AGENT_UNAVAILABLE_MESSAGE);
        const agent = new CancellableAgent(socketPath);
        entry.agent = agent;
        targetAgent = agent;
        targetAuthHandler = signInWithAgent(server.user, agent, onTargetRefused);
      } else {
        const getSecret = async () => entry.typed?.value ?? (server.hasSecret ? await readSecret(id) : null);
        if (server.auth === 'password') {
          const password = await getSecret();
          if (!isCurrent()) return;
          if (password === null) return stop({ status: 'secret', isWrong: false });
          targetAuthHandler = signInWithPassword(server.user, password, onTargetRefused);
        } else {
          const content = await readFile(expandHome(server.keyPath)).catch(() => null);
          if (!isCurrent()) return;
          if (!content) return fail('Could not read the key', `There is no readable key at ${server.keyPath}. Choose another one in Edit server.`);
          const passphrase = needsPassphrase(content) ? await getSecret() : undefined;
          if (!isCurrent()) return;
          if (passphrase === null) return stop({ status: 'secret', isWrong: false });
          const key = await parsePrivateKey(content, passphrase);
          if (!isCurrent()) return;
          if (key instanceof Error && passphrase !== undefined) return stop({ status: 'secret', isWrong: true });
          if (key instanceof Error || !key.isPrivateKey()) return fail('Could not read the key', `${server.keyPath} cannot be used. Choose a private key in Edit server.`);
          targetAuthHandler = signInWithKey(server.user, key, onTargetRefused);
        }
      }
      if (!isCurrent()) return;
      if (server.jumpId !== null) {
        const latest = readServers().find((candidate) => candidate.id === server.jumpId) ?? null;
        if (!latest || !jump || jumpIdentityOf(latest) !== jumpIdentityOf(jump)) {
          if (jumpCredential?.auth === 'agent') {
            entry.jumpAgent = null;
            jumpCredential.agent.close();
          }
          if (targetAgent) {
            entry.agent = null;
            targetAgent.close();
          }
          continue;
        }
      }
      break;
    }
    if (!targetAuthHandler) return;
    const resolvedTargetAuthHandler = targetAuthHandler;

    const deadline = Date.now() + NETWORK_TIMEOUT;
    const remaining = () => Math.max(1, deadline - Date.now());
    entry.networkTimer = setTimeout(failTimeout, NETWORK_TIMEOUT);

    const attachTarget = (client: Client, channel?: ClientChannel) => {
      entry.client = client;
      client.on('error', (error) => targetGone(error));
      client.on('close', () => targetGone());
      client.on('ready', async () => {
        if (!isCurrent() || entry.client !== client) return;
        client.setNoDelay(true);
        phase = 'shell';
        try {
          const shell = await openShell(client, server.folder, (changed) => announceOutput(id, endOf(changed)), entry.closing.signal);
          if (!isCurrent()) return;
          let hasExited = false;
          shell.channel.on('exit', () => {
            hasExited = true;
          });
          shell.channel.on('close', () => {
            if (!isCurrent()) return;
            const at = Date.now();
            if (hasExited) {
              stop({ status: 'ended', reason: 'exit', at }, true);
              return;
            }
            entry.reconnectWanted = true;
            entry.reconnectAt = at;
            entry.reconnectAttempt = 0;
            stop({ status: 'ended', reason: 'lost', at }, true);
            scheduleReconnect(id);
          });
          entry.shell = shell;
          clearTimer();
          const savedTyped = entry.typed;
          const savedRevision = entry.typedRevision;
          entry.typed = null;
          entry.typedRevision = null;
          entry.jumpTyped = null;
          entry.jumpTypedIdentity = null;
          clearReconnect(entry);
          entry.connection = { status: 'connected' };
          announceState();
          if (savedTyped && savedRevision !== null) await keepTyped(server, savedTyped, savedRevision).catch(() => warn(NOT_SAVED));
        } catch (error) {
          if (!isCurrent()) return;
          fail('Could not open a terminal', `${server.host} did not start a terminal for the user ${server.user}. ${messageOf(error)}`, true);
        }
      });
      const options = {
        host: server.host,
        port: server.port,
        username: server.user,
        authHandler: resolvedTargetAuthHandler,
        readyTimeout: remaining(),
        keepaliveInterval: 15_000,
        keepaliveCountMax: 3,
        algorithms: { serverHostKey: hostKeyOrder(server.trust?.type) },
        hostVerifier: (key: Buffer) => {
          const fingerprint = `SHA256:${createHash('sha256').update(key).digest('base64').replace(/=+$/, '')}`;
          if (server.trust?.fingerprint === fingerprint) return true;
          if (isCurrent()) {
            entry.keyType = key.subarray(4, 4 + key.readUInt32BE(0)).toString('latin1');
            stop({ status: 'trust', fingerprint, trusted: server.trust && { fingerprint: server.trust.fingerprint, at: server.trust.at } });
          }
          return false;
        },
        ...(channel ? { sock: channel } : {}),
      };
      client.connect(options);
    };

    if (jump && jumpCredential) {
      const jumpClient = new Client();
      entry.jumpClient = jumpClient;
      phase = 'jump';
      let isJumpMismatch = false;
      const jumpHandler =
        jumpCredential.auth === 'password'
          ? signInWithPassword(jump.user, jumpCredential.password, onJumpRefused)
          : jumpCredential.auth === 'key'
            ? signInWithKey(jump.user, jumpCredential.key, onJumpRefused)
            : signInWithAgent(jump.user, jumpCredential.agent, onJumpRefused);
      jumpClient.on('error', (error) => jumpGone(error, isJumpMismatch));
      jumpClient.on('close', () => jumpGone(undefined, isJumpMismatch));
      jumpClient.on('ready', () => {
        if (!isCurrent() || entry.jumpClient !== jumpClient) return;
        jumpClient.setNoDelay(true);
        phase = 'channel';
        jumpClient.forwardOut('127.0.0.1', 0, server.host, server.port, (error, channel) => {
          if (!isCurrent()) {
            channel?.close();
            return;
          }
          if (error) {
            jumpGone(error);
            return;
          }
          entry.jumpChannel = channel;
          channel.on('error', (channelError: Error) => jumpGone(channelError));
          channel.on('close', () => jumpGone());
          phase = 'target';
          const client = new Client();
          attachTarget(client, channel);
        });
      });
      jumpClient.connect({
        host: jump.host,
        port: jump.port,
        username: jump.user,
        authHandler: jumpHandler,
        readyTimeout: remaining(),
        keepaliveInterval: 15_000,
        keepaliveCountMax: 3,
        algorithms: { serverHostKey: hostKeyOrder(jump.trust?.type) },
        hostVerifier: (key: Buffer) => {
          const fingerprint = `SHA256:${createHash('sha256').update(key).digest('base64').replace(/=+$/, '')}`;
          if (jump?.trust?.fingerprint === fingerprint) return true;
          isJumpMismatch = true;
          return false;
        },
      });
      return;
    }

    phase = 'target';
    const client = new Client();
    attachTarget(client);
  })().catch((error: Error & { code?: string; level?: string }) => fail(...explain(error, server), isNetworkError(error)));
}

function isNetworkError(error: Error & { code?: string; level?: string }): boolean {
  return (
    error.level === 'client-timeout' ||
    error.level === 'client-socket' ||
    ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'EHOSTUNREACH', 'ETIMEDOUT', 'ECONNRESET', 'EPIPE'].includes(error.code ?? '') ||
    /before handshake|closed the connection|no response|socket/i.test(error.message)
  );
}

/** Saves what the server accepted, or forgets the old one when Save was unticked. */
async function keepTyped(server: StoredServer, typed: TypedSecret, revision: number): Promise<void> {
  let warning: string | null = null;
  const release = await acquireServerChange();
  try {
    const now = readServers().find((candidate) => candidate.id === server.id);
    if (!now || !isSameTarget(now, server) || now.secretRevision !== revision) return;
    const { value, isSaved } = typed;
    let isDone = true;
    if (isSaved) {
      isDone = await storeSecret(now.id, now.name, value);
      if (!isDone) {
        warning = NOT_SAVED;
        await clearSecret(now.id);
      }
    } else if (now.hasSecret) {
      isDone = await clearSecret(now.id);
      if (!isDone) warning = NOT_DELETED;
    }
    const hasSecret = isSaved && isDone;
    await changeServers((servers) => servers.map((candidate) => (candidate.id === now.id ? { ...candidate, hasSecret, secretRevision: now.secretRevision + 1 } : candidate)));
    announceState();
  } finally {
    release();
  }
  if (warning) warn(warning);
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
  const { connection, keyType } = entry;
  if (connection.status !== 'trust' || connection.fingerprint !== fingerprint || !keyType) {
    throw new ServiceError('STALE', 'This question is no longer open. Connect again.');
  }
  const release = tryServerChange();
  if (!release) throw new ServiceError('BUSY', 'Another server change is in progress. Try again.');
  // Closed before the first wait, so a second answer finds no question.
  entry.connection = { status: 'idle' };
  try {
    await changeServers((servers) => servers.map((server) => (server.id === id ? { ...server, trust: { type: keyType, fingerprint, at: Date.now() } } : server)));
  } finally {
    release();
  }
  startAttempt(id);
}

/** Also cancels an attempt or a question, or clears what is left of the last session. */
export function disconnect(id: string): void {
  const entry = entryOf(id);
  clearReconnect(entry);
  entry.reconnectHold = false;
  settle(entry, { status: 'idle' });
  entry.shell = null;
}

export function forgetConnection(id: string): void {
  disconnect(id);
  entries.delete(id);
}

/** Cancels pending automatic reconnect without ending a connected session or clearing a held draft. */
export function cancelReconnect(id: string): void {
  clearReconnect(entryOf(id));
}

/** Holds automatic reconnecting while the panel has an unsaved file for this server. */
export function setReconnectHold(id: string, isHeld: boolean): void {
  findServer(id);
  const entry = entryOf(id);
  if (entry.reconnectHold === isHeld) return;
  entry.reconnectHold = isHeld;
  if (isHeld) {
    if (entry.reconnectTimer) {
      clearTimeout(entry.reconnectTimer);
      entry.reconnectTimer = null;
    }
    if (!entry.reconnectWanted) return;
    const at = entry.reconnectAt ?? Date.now();
    if (entry.connection.status === 'reconnecting' || entry.connection.status === 'failed') {
      entry.connection = { status: 'ended', reason: 'lost', at };
      announceState();
      return;
    }
    if (entry.connection.status === 'connecting' && entry.connection.isReconnecting) {
      settle(entry, { status: 'ended', reason: 'lost', at });
      return;
    }
    return;
  }
  if (entry.reconnectWanted && entry.connection.status === 'ended' && entry.connection.reason === 'lost' && entry.attempt === null) scheduleReconnect(id);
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
