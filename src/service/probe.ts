import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client, utils, type ParsedKey, type SFTPWrapper } from 'ssh2';
import type { ListAnswer, ProbeAnswer, ProbeListRequest, ProbeStartRequest, StoredServer } from '../contract.ts';
import { AGENT_UNAVAILABLE_MESSAGE, agentRefusedMessage, explain, hostKeyOrder, secondStepMessage, signInWithAgent, signInWithKey, signInWithPassword, type OnRefused } from './connections.ts';
import { agentSocketPath, canReachAgent, CancellableAgent } from './agent.ts';
import { ServiceError } from './errors.ts';
import { listThrough } from './files.ts';
import { readSecret } from './secrets.ts';
import { isSameTarget, readServers } from './store.ts';
import { expandHome, needsPassphrase, readKey } from './ssh-config.ts';

const CONNECT_TIMEOUT = 8_000;
const SECRET_TIMEOUT = 3_000;
const IDLE_TIMEOUT = 10 * 60_000;

type Target = Pick<StoredServer, 'host' | 'port' | 'user' | 'auth' | 'keyPath'>;
type Trust = { type: string; fingerprint: string; at: number };
type TrustForTarget = Trust & { host: string; port: number };
type PendingTrust = { host: string; port: number; type: string; fingerprint: string };

type ProbeCredentials =
  | { auth: 'password'; password: string }
  | { auth: 'key'; key: ParsedKey }
  | { auth: 'agent'; agent: CancellableAgent };

type Probe = {
  probe: string;
  client: Client | null;
  agent: CancellableAgent | null;
  sftp: Promise<SFTPWrapper> | null;
  isConnected: boolean;
  target: Target | null;
  targetKey: string | null;
  credentialKey: string | null;
  /** A fingerprint trusted in this form, only for this host and port. */
  trust: TrustForTarget | null;
  /** A fingerprint the server showed at the trust question. */
  pending: PendingTrust | null;
  timer: NodeJS.Timeout | null;
};

const probes = new Map<string, Probe>();
/** The latest start for each form, so a closed or replaced attempt cannot open a connection later. */
const runs = new Map<string, symbol>();

const hash = (...parts: string[]) => createHash('sha256').update(parts.join('\0')).digest('hex');

function touch(probe: Probe) {
  if (probe.timer) clearTimeout(probe.timer);
  probe.timer = setTimeout(() => {
    if (probes.get(probe.probe) !== probe) return;
    // End the connection and release its sign-in, but keep what the form trusted until the form closes.
    stopClient(probe);
    probe.target = null;
    probe.targetKey = null;
    probe.credentialKey = null;
    probe.timer = null;
  }, IDLE_TIMEOUT);
  probe.timer.unref();
}

function stopClient(probe: Probe) {
  const { client, sftp, agent } = probe;
  probe.client = null;
  probe.agent = null;
  probe.isConnected = false;
  probe.sftp = null;
  sftp?.then((channel) => channel.end(), () => {});
  client?.end();
  agent?.close();
}

export function closeProbe(id: string): void {
  runs.delete(id);
  const probe = probes.get(id);
  if (!probe) return;
  probes.delete(id);
  if (probe.timer) clearTimeout(probe.timer);
  stopClient(probe);
}

function missingSecret(auth: Target['auth']): ServiceError {
  const message = auth === 'password' ? 'Type the password to test.' : 'Type the passphrase to test.';
  return new ServiceError('BAD_FIELD', message, { secret: message });
}

async function secretValue(request: ProbeStartRequest, saved: StoredServer | undefined): Promise<string | undefined> {
  if (request.secret.kind === 'typed') return request.secret.value;
  if (request.secret.kind === 'none') return undefined;
  if (!saved || !saved.hasSecret || !isSameTarget(saved, request)) throw missingSecret(request.auth);
  // A locked keyring must not hold the test request open.
  const value = await readSecret(saved.id, SECRET_TIMEOUT);
  if (!value) throw missingSecret(request.auth);
  return value;
}

/** A fingerprint the form's temporary connection trusted, if it is for this host and port. */
export function trustFromProbe(id: string | null, host: string, port: number): Trust | null {
  if (!id) return null;
  const probe = probes.get(id);
  if (!probe?.trust || probe.trust.host !== host || probe.trust.port !== port) return null;
  const { type, fingerprint, at } = probe.trust;
  return { type, fingerprint, at };
}

export async function startProbe(request: ProbeStartRequest): Promise<ProbeAnswer> {
  const run = Symbol();
  runs.set(request.probe, run);
  try {
    return await startProbeRun(request, run);
  } catch (error) {
    if (runs.get(request.probe) === run) runs.delete(request.probe);
    throw error;
  }
}

async function startProbeRun(request: ProbeStartRequest, run: symbol): Promise<ProbeAnswer> {
  const isCurrentRun = () => runs.get(request.probe) === run;
  if (request.auth === 'key' && !(await readKey(request.keyPath))) {
    throw new ServiceError('BAD_FIELD', 'The key was not found.', { keyPath: 'No private key here. Check the path or choose a key.' });
  }
  const saved = readServers().find((server) => server.id === request.id);
  const target: Target = { host: request.host, port: request.port, user: request.user, auth: request.auth, keyPath: request.keyPath };
  let credentials: ProbeCredentials;
  let credentialKey: string;
  if (request.auth === 'password') {
    const password = await secretValue(request, saved);
    if (!password) throw missingSecret('password');
    credentials = { auth: 'password', password };
    credentialKey = hash('password', password);
  } else if (request.auth === 'key') {
    const content = await readFile(expandHome(request.keyPath)).catch(() => null);
    if (!content) throw new ServiceError('BAD_FIELD', 'The key was not found.', { keyPath: 'No private key here. Check the path or choose a key.' });
    const isEncrypted = needsPassphrase(content);
    const passphrase = isEncrypted ? await secretValue(request, saved) : undefined;
    if (isEncrypted && !passphrase) throw missingSecret('key');
    const parsed = utils.parseKey(content, passphrase);
    if (parsed instanceof Error || !parsed.isPrivateKey()) {
      const message = parsed instanceof Error && isEncrypted ? `The passphrase did not open ${request.keyPath}.` : `${request.keyPath} cannot be used. Choose a private key in Edit server.`;
      return { status: 'failed', title: 'Could not read the key', message };
    }
    credentials = { auth: 'key', key: parsed };
    credentialKey = hash('key', content.toString('base64'), passphrase ?? '');
  } else {
    const socketPath = agentSocketPath();
    const isReachable = socketPath !== null && await canReachAgent(socketPath);
    if (!isCurrentRun()) throw new ServiceError('STALE', 'This test was cancelled. Test again.');
    if (socketPath === null || !isReachable) {
      const existing = probes.get(request.probe);
      if (existing) {
        stopClient(existing);
        existing.target = null;
        existing.targetKey = null;
        existing.credentialKey = null;
      }
      return { status: 'failed', title: 'Could not use the SSH agent', message: AGENT_UNAVAILABLE_MESSAGE };
    }
    credentials = { auth: 'agent', agent: new CancellableAgent(socketPath) };
    credentialKey = hash('agent', socketPath);
  }

  // A close or another start happened while the key or secret was being read.
  if (!isCurrentRun()) throw new ServiceError('STALE', 'This test was cancelled. Test again.');

  const probe = probes.get(request.probe) ?? { probe: request.probe, client: null, agent: null, sftp: null, isConnected: false, target: null, targetKey: null, credentialKey: null, trust: null, pending: null, timer: null };
  probes.set(request.probe, probe);
  touch(probe);
  // Trust belongs to a host and port, not to a user or password.
  if (probe.trust && (probe.trust.host !== target.host || probe.trust.port !== target.port)) probe.trust = null;

  if (request.acceptFingerprint !== null) {
    const pending = probe.pending;
    if (!pending || pending.host !== target.host || pending.port !== target.port || pending.fingerprint !== request.acceptFingerprint) {
      throw new ServiceError('STALE', 'This question is no longer open. Test again.');
    }
    probe.trust = { host: target.host, port: target.port, type: pending.type, fingerprint: pending.fingerprint, at: Date.now() };
    probe.pending = null;
  } else {
    probe.pending = null;
  }

  const targetKey = hash(JSON.stringify([target.host, target.port, target.user, target.auth, target.keyPath]));
  if (target.auth !== 'agent' && probe.isConnected && probe.client && probe.target && isSameTarget(probe.target, target) && probe.targetKey === targetKey && probe.credentialKey === credentialKey) {
    return { status: 'connected' };
  }

  stopClient(probe);
  probe.target = target;
  probe.targetKey = targetKey;
  probe.credentialKey = credentialKey;
  if (credentials.auth === 'agent') probe.agent = credentials.agent;
  const savedTrust = saved && saved.host === target.host && saved.port === target.port ? saved.trust : null;
  const trusted: TrustForTarget | null = probe.trust ?? (savedTrust ? { host: target.host, port: target.port, ...savedTrust } : null);
  return connectProbe(probe, target, trusted, credentials);
}

function connectProbe(probe: Probe, target: Target, trusted: TrustForTarget | null, credentials: ProbeCredentials): Promise<ProbeAnswer> {
  return new Promise((resolve) => {
    const client = new Client();
    probe.client = client;
    probe.isConnected = false;
    let answered = false;
    let timer: NodeJS.Timeout | undefined;
    const finish = (answer: ProbeAnswer) => {
      if (answered) return;
      answered = true;
      if (timer) clearTimeout(timer);
      if (answer.status !== 'connected') {
        if (probe.client === client) stopClient(probe);
        else client.end();
      }
      resolve(answer);
    };
    const fail = (title: string, message: string) => finish({ status: 'failed', title, message });
    const onRefused: OnRefused = (reason) => {
      if (reason === 'not allowed') fail('Could not sign in', `${target.host} does not allow signing in with a password. Choose Private key in Edit server.`);
      else if (reason === 'more asked') fail('This sign-in is not supported yet', secondStepMessage(target.host, target.auth));
      else if (target.auth === 'password') fail('Could not sign in', 'The server did not accept this password.');
      else if (target.auth === 'key') fail('Could not sign in', `${target.host} refused the key ${target.keyPath} for the user ${target.user}.`);
      else fail('Could not sign in', agentRefusedMessage(target.host, target.user));
    };

    timer = setTimeout(() => {
      fail('Could not reach the server', `${target.host} did not answer on port ${target.port}. Check the address, your network and any VPN.`);
    }, CONNECT_TIMEOUT);

    client.on('error', (error) => {
      if (answered) {
        if (probe.client === client) stopClient(probe);
        return;
      }
      fail(...explain(error, target));
    });
    client.on('close', () => {
      if (!answered) {
        fail(...explain(new Error('The server closed the connection.'), target));
        return;
      }
      if (probe.client === client) stopClient(probe);
    });
    client.on('ready', () => {
      if (answered || probe.client !== client) return;
      answered = true;
      if (timer) clearTimeout(timer);
      client.setNoDelay(true);
      probe.isConnected = true;
      probe.pending = null;
      resolve({ status: 'connected' });
    });

    const authHandler =
      credentials.auth === 'key'
        ? signInWithKey(target.user, credentials.key, onRefused)
        : credentials.auth === 'agent'
          ? signInWithAgent(target.user, credentials.agent, onRefused)
          : signInWithPassword(target.user, credentials.password, onRefused);
    client.connect({
      host: target.host,
      port: target.port,
      username: target.user,
      authHandler,
      readyTimeout: CONNECT_TIMEOUT + 2_000,
      keepaliveInterval: 15_000,
      keepaliveCountMax: 3,
      algorithms: { serverHostKey: hostKeyOrder(trusted?.type) },
      hostVerifier: (key: Buffer) => {
        const fingerprint = `SHA256:${createHash('sha256').update(key).digest('base64').replace(/=+$/, '')}`;
        if (trusted?.fingerprint === fingerprint) return true;
        const type = key.subarray(4, 4 + key.readUInt32BE(0)).toString('latin1');
        probe.pending = { host: target.host, port: target.port, type, fingerprint };
        finish({ status: 'trust', fingerprint, trusted: trusted ? { fingerprint: trusted.fingerprint, at: trusted.at } : null });
        return false;
      },
    });
  });
}

export async function listProbe(request: ProbeListRequest): Promise<ListAnswer> {
  const probe = probes.get(request.probe);
  if (!probe || !probe.isConnected || !probe.client || !probe.target) throw new ServiceError('STALE', 'This test connection has ended. Test again.');
  touch(probe);
  const { host, user } = probe.target;
  return listThrough(probe, () => probe.isConnected, { host, user }, request.path || '~', 'This test connection has ended. Test again.');
}
