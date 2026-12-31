import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client, type ClientChannel, type ParsedKey, type SFTPWrapper } from 'ssh2';
import { jumpIdentityOf, type ListAnswer, type ProbeAnswer, type ProbeListRequest, type ProbeStartRequest, type StoredServer } from '../contract.ts';
import { agentSocketPath, canReachAgent, CancellableAgent } from './agent.ts';
import { AGENT_UNAVAILABLE_MESSAGE, agentRefusedMessage, explain, hostKeyOrder, secondStepMessage, signInWithAgent, signInWithKey, signInWithPassword, type OnRefused } from './connections.ts';
import { ServiceError } from './errors.ts';
import { listThrough } from './files.ts';
import {
  jumpAgentFailure,
  jumpAgentRefused,
  jumpAgentUnavailable,
  jumpChangedFingerprint,
  jumpClosed,
  jumpKeyMissing,
  jumpKeyRefused,
  jumpKeyUnusable,
  jumpMissing,
  jumpNotAllowed,
  jumpNotTrusted,
  jumpSecondStep,
  jumpUnavailable,
  jumpUnreachable,
  readJumpRecord,
} from './jump.ts';
import { keyProblemMessage, needsPassphrase, parsePrivateKey, resolveKey } from './keys.ts';
import { readSecret } from './secrets.ts';
import { isSameTarget, readServers } from './store.ts';
import { expandHome } from './ssh-config.ts';

const CONNECT_TIMEOUT = 8_000;
const SECRET_TIMEOUT = 3_000;
const IDLE_TIMEOUT = 10 * 60_000;

type Target = Pick<StoredServer, 'host' | 'port' | 'user' | 'auth' | 'keyPath'> & { jumpId: string | null };
type Trust = { type: string; fingerprint: string; at: number };
type TrustForTarget = Trust & { host: string; port: number };
type PendingTrust = { host: string; port: number; type: string; fingerprint: string };

type TargetCredentials =
  | { auth: 'password'; password: string }
  | { auth: 'key'; key: ParsedKey }
  | { auth: 'agent'; agent: CancellableAgent };

type JumpAuth =
  | { auth: 'password'; password: string }
  | { auth: 'key'; key: ParsedKey }
  | { auth: 'agent'; agent: CancellableAgent };

type JumpPlan = { jump: StoredServer; identity: string; auth: JumpAuth };

type Probe = {
  probe: string;
  attempt: symbol | null;
  client: Client | null;
  agent: CancellableAgent | null;
  jumpClient: Client | null;
  jumpChannel: ClientChannel | null;
  jumpAgent: CancellableAgent | null;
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

type RunState = { controller: AbortController };

const probes = new Map<string, Probe>();
/** The latest start for each form, so a closed or replaced attempt cannot open a connection later. */
const runs = new Map<string, symbol>();
/** A run's jump keyring lookup can be cancelled by closing the probe or starting another test. */
const runStates = new Map<symbol, RunState>();
/** In-flight jump lookups by form, including abandoned runs that may still hold the server lock. */
const probeLookups = new Map<string, Set<Promise<void>>>();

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
  const { client, sftp, agent, jumpClient, jumpChannel, jumpAgent } = probe;
  probe.attempt = null;
  probe.client = null;
  probe.agent = null;
  probe.jumpClient = null;
  probe.jumpChannel = null;
  probe.jumpAgent = null;
  probe.isConnected = false;
  probe.sftp = null;
  sftp?.then((channel) => channel.end(), () => {});
  client?.end();
  agent?.close();
  jumpChannel?.close();
  jumpClient?.end();
  jumpAgent?.close();
}

export async function closeProbe(id: string, keepTrust = false): Promise<void> {
  const run = runs.get(id);
  const state = run ? runStates.get(run) : undefined;
  runs.delete(id);
  state?.controller.abort();
  const lookups = probeLookups.get(id);
  const pendingLookups = lookups ? [...lookups] : [];
  const probe = probes.get(id);
  if (probe) {
    if (probe.timer) clearTimeout(probe.timer);
    probe.timer = null;
    stopClient(probe);
    if (keepTrust) {
      probe.target = null;
      probe.targetKey = null;
      probe.credentialKey = null;
      probe.pending = null;
    } else {
      probes.delete(id);
    }
  }
  await Promise.all(pendingLookups);
}

function missingSecret(auth: Target['auth']): ServiceError {
  const message = auth === 'password' ? 'Type the password to test.' : 'Type the passphrase to test.';
  return new ServiceError('BAD_FIELD', message, { secret: message });
}

async function secretValue(request: ProbeStartRequest, target: Target, saved: StoredServer | undefined): Promise<string | undefined> {
  if (request.secret.kind === 'typed') return request.secret.value;
  if (request.secret.kind === 'none') return undefined;
  if (!saved || !saved.hasSecret || !isSameTarget(saved, target)) throw missingSecret(target.auth);
  // A locked keyring must not hold the test request open.
  const value = await readSecret(saved.id, SECRET_TIMEOUT);
  if (!value) throw missingSecret(target.auth);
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
  const previous = runs.get(request.probe);
  const state: RunState = { controller: new AbortController() };
  runs.set(request.probe, run);
  runStates.set(run, state);
  if (previous) runStates.get(previous)?.controller.abort();
  try {
    return await startProbeRun(request, run, state);
  } catch (error) {
    if (runs.get(request.probe) === run) runs.delete(request.probe);
    throw error;
  } finally {
    runStates.delete(run);
  }
}

function closeExistingProbe(id: string): void {
  const existing = probes.get(id);
  if (!existing) return;
  stopClient(existing);
  existing.target = null;
  existing.targetKey = null;
  existing.credentialKey = null;
}

async function startProbeRun(request: ProbeStartRequest, run: symbol, state: RunState): Promise<ProbeAnswer> {
  const isCurrentRun = () => runs.get(request.probe) === run;
  let keyPath = request.keyPath;
  if (request.auth === 'key') {
    const resolved = await resolveKey(keyPath);
    if (!isCurrentRun()) throw new ServiceError('STALE', 'This test was cancelled. Test again.');
    if (!resolved.ok) throw new ServiceError('BAD_FIELD', 'The key was not found.', { keyPath: keyProblemMessage(resolved.problem) });
    keyPath = resolved.key.path;
  }
  const saved = readServers().find((server) => server.id === request.id);
  const target: Target = { host: request.host, port: request.port, user: request.user, auth: request.auth, keyPath, jumpId: request.jumpId };
  let targetCredentials: TargetCredentials;
  let targetCredentialKey: string;
  if (request.auth === 'password') {
    const password = await secretValue(request, target, saved);
    if (!password) throw missingSecret('password');
    targetCredentials = { auth: 'password', password };
    targetCredentialKey = hash('password', password);
  } else if (request.auth === 'key') {
    const content = await readFile(expandHome(target.keyPath)).catch(() => null);
    if (!content) throw new ServiceError('BAD_FIELD', 'The key was not found.', { keyPath: keyProblemMessage('missing') });
    const isEncrypted = needsPassphrase(content);
    const passphrase = isEncrypted ? await secretValue(request, target, saved) : undefined;
    if (isEncrypted && !passphrase) throw missingSecret('key');
    const parsed = await parsePrivateKey(content, passphrase);
    if (!isCurrentRun()) throw new ServiceError('STALE', 'This test was cancelled. Test again.');
    if (parsed instanceof Error || !parsed.isPrivateKey()) {
      const message = parsed instanceof Error && isEncrypted ? `The passphrase did not open ${target.keyPath}.` : `${target.keyPath} cannot be used. Choose a private key in Edit server.`;
      return { status: 'failed', title: 'Could not read the key', message };
    }
    targetCredentials = { auth: 'key', key: parsed };
    targetCredentialKey = hash('key', content.toString('base64'), passphrase ?? '');
  } else {
    const socketPath = agentSocketPath();
    const isReachable = socketPath !== null && await canReachAgent(socketPath);
    if (!isCurrentRun()) throw new ServiceError('STALE', 'This test was cancelled. Test again.');
    if (socketPath === null || !isReachable) {
      closeExistingProbe(request.probe);
      return { status: 'failed', title: 'Could not use the SSH agent', message: AGENT_UNAVAILABLE_MESSAGE };
    }
    targetCredentials = { auth: 'agent', agent: new CancellableAgent(socketPath) };
    targetCredentialKey = hash('agent', socketPath);
  }

  const closeTargetAgent = () => {
    if (targetCredentials.auth === 'agent') targetCredentials.agent.close();
  };
  let jumpPlan: JumpPlan | null = null;
  if (request.jumpId !== null) {
    for (;;) {
      const budget = setTimeout(() => state.controller.abort(), SECRET_TIMEOUT);
      const { promise: lookupDone, resolve: releaseLookup } = Promise.withResolvers<void>();
      let lookups = probeLookups.get(request.probe);
      if (!lookups) {
        lookups = new Set();
        probeLookups.set(request.probe, lookups);
      }
      lookups.add(lookupDone);
      let read: { jump: StoredServer | null; secret: string | null } | null = null;
      try {
        read = await readJumpRecord(request.jumpId, {
          signal: state.controller.signal,
          waitTimeoutMs: SECRET_TIMEOUT,
          secretTimeoutMs: SECRET_TIMEOUT,
          typedIdentity: request.jumpSecret.kind === 'typed' ? request.jumpSecret.identity : null,
        });
      } catch {
        if (!isCurrentRun()) {
          closeTargetAgent();
          throw new ServiceError('STALE', 'This test was cancelled. Test again.');
        }
        const existing = readServers().find((server) => server.id === request.jumpId) ?? null;
        if (!existing) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: 'failed', ...titleMessage(jumpMissing()) };
        }
        if (existing.id === request.id || existing.jumpId !== null) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: 'failed', ...titleMessage(jumpUnavailable(existing)) };
        }
        if (existing.trust === null) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: 'failed', ...titleMessage(jumpNotTrusted(existing)) };
        }
        closeTargetAgent();
        closeExistingProbe(request.probe);
        if (existing.auth === 'agent' || !existing.hasSecret) {
          return { status: 'failed', title: 'Could not use the jump host', message: 'The jump host could not be read in time. Try again.' };
        }
        return { status: 'jump-secret', kind: existing.auth === 'password' ? 'password' : 'passphrase', isWrong: false, identity: jumpIdentityOf(existing) };
      } finally {
        clearTimeout(budget);
        lookups.delete(lookupDone);
        if (lookups.size === 0) probeLookups.delete(request.probe);
        releaseLookup();
      }
      if (!isCurrentRun()) {
        closeTargetAgent();
        throw new ServiceError('STALE', 'This test was cancelled. Test again.');
      }
      const found = read.jump;
      if (!found) {
        closeTargetAgent();
        closeExistingProbe(request.probe);
        return { status: 'failed', ...titleMessage(jumpMissing()) };
      }
      if (found.id === request.id || found.jumpId !== null) {
        closeTargetAgent();
        closeExistingProbe(request.probe);
        return { status: 'failed', ...titleMessage(jumpUnavailable(found)) };
      }
      if (found.trust === null) {
        closeTargetAgent();
        closeExistingProbe(request.probe);
        return { status: 'failed', ...titleMessage(jumpNotTrusted(found)) };
      }
      const identity = jumpIdentityOf(found);
      const typed = request.jumpSecret.kind === 'typed' && request.jumpSecret.identity === identity ? request.jumpSecret.value : null;
      const savedSecret = read.secret;
      let jumpAuth: JumpAuth;
      if (found.auth === 'password') {
        const password = typed ?? savedSecret;
        if (password === null) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: 'jump-secret', kind: 'password', isWrong: false, identity };
        }
        jumpAuth = { auth: 'password', password };
      } else if (found.auth === 'key') {
        const content = await readFile(expandHome(found.keyPath)).catch(() => null);
        if (!isCurrentRun()) {
          closeTargetAgent();
          throw new ServiceError('STALE', 'This test was cancelled. Test again.');
        }
        if (!content) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: 'failed', ...titleMessage(jumpKeyMissing(found)) };
        }
        if (needsPassphrase(content)) {
          const passphrase = typed ?? savedSecret;
          if (passphrase === null) {
            closeTargetAgent();
            closeExistingProbe(request.probe);
            return { status: 'jump-secret', kind: 'passphrase', isWrong: false, identity };
          }
          const key = await parsePrivateKey(content, passphrase);
          if (!isCurrentRun()) {
            closeTargetAgent();
            throw new ServiceError('STALE', 'This test was cancelled. Test again.');
          }
          if (key instanceof Error || !key.isPrivateKey()) {
            closeTargetAgent();
            closeExistingProbe(request.probe);
            return { status: 'jump-secret', kind: 'passphrase', isWrong: true, identity };
          }
          jumpAuth = { auth: 'key', key };
        } else {
          const key = await parsePrivateKey(content);
          if (!isCurrentRun()) {
            closeTargetAgent();
            throw new ServiceError('STALE', 'This test was cancelled. Test again.');
          }
          if (key instanceof Error || !key.isPrivateKey()) {
            closeTargetAgent();
            closeExistingProbe(request.probe);
            return { status: 'failed', ...titleMessage(jumpKeyUnusable(found)) };
          }
          jumpAuth = { auth: 'key', key };
        }
      } else {
        const socketPath = agentSocketPath();
        if (!socketPath) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: 'failed', ...titleMessage(jumpAgentUnavailable(found)) };
        }
        const isReachable = await canReachAgent(socketPath);
        if (!isCurrentRun()) {
          closeTargetAgent();
          throw new ServiceError('STALE', 'This test was cancelled. Test again.');
        }
        if (!isReachable) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: 'failed', ...titleMessage(jumpAgentUnavailable(found)) };
        }
        jumpAuth = { auth: 'agent', agent: new CancellableAgent(socketPath) };
      }
      const latest = readServers().find((server) => server.id === request.jumpId) ?? null;
      if (!latest || jumpIdentityOf(latest) !== identity) {
        if (jumpAuth.auth === 'agent') jumpAuth.agent.close();
        continue;
      }
      jumpPlan = { jump: found, identity, auth: jumpAuth };
      break;
    }
  }

  const closeUnusedAgents = () => {
    closeTargetAgent();
    if (jumpPlan?.auth.auth === 'agent') jumpPlan.auth.agent.close();
  };
  // A close or another start happened while the key or secret was being read.
  if (!isCurrentRun()) {
    closeUnusedAgents();
    throw new ServiceError('STALE', 'This test was cancelled. Test again.');
  }

  const probe =
    probes.get(request.probe) ??
    ({ probe: request.probe, attempt: null, client: null, agent: null, jumpClient: null, jumpChannel: null, jumpAgent: null, sftp: null, isConnected: false, target: null, targetKey: null, credentialKey: null, trust: null, pending: null, timer: null } satisfies Probe);
  probes.set(request.probe, probe);
  touch(probe);
  // Trust belongs to a host and port, not to a user or password.
  if (probe.trust && (probe.trust.host !== target.host || probe.trust.port !== target.port)) probe.trust = null;

  if (request.acceptFingerprint !== null) {
    const pending = probe.pending;
    if (!pending || pending.host !== target.host || pending.port !== target.port || pending.fingerprint !== request.acceptFingerprint) {
      closeUnusedAgents();
      throw new ServiceError('STALE', 'This question is no longer open. Test again.');
    }
    probe.trust = { host: target.host, port: target.port, type: pending.type, fingerprint: pending.fingerprint, at: Date.now() };
    probe.pending = null;
  } else {
    probe.pending = null;
  }

  const targetKey = hash(JSON.stringify([target.host, target.port, target.user, target.auth, target.keyPath, request.jumpId]));
  const credentialKey = jumpPlan ? hash(targetCredentialKey, jumpPlan.identity, request.jumpSecret.kind === 'typed' ? request.jumpSecret.value : '', request.jumpSecret.kind === 'typed' ? request.jumpSecret.identity : '') : targetCredentialKey;
  if (
    request.jumpId === null &&
    target.auth !== 'agent' &&
    probe.isConnected &&
    probe.client &&
    probe.target &&
    isSameTarget(probe.target, target) &&
    probe.targetKey === targetKey &&
    probe.credentialKey === credentialKey
  ) {
    return { status: 'connected' };
  }

  stopClient(probe);
  if (jumpPlan) {
    // Earlier failure paths already closed unused objects; this closes any prior probe connection.
    probe.jumpAgent = jumpPlan.auth.auth === 'agent' ? jumpPlan.auth.agent : null;
  }
  probe.target = target;
  probe.targetKey = targetKey;
  probe.credentialKey = credentialKey;
  if (targetCredentials.auth === 'agent') probe.agent = targetCredentials.agent;
  const savedTrust = saved && saved.host === target.host && saved.port === target.port ? saved.trust : null;
  const trusted: TrustForTarget | null = probe.trust ?? (savedTrust ? { host: target.host, port: target.port, ...savedTrust } : null);
  return connectProbe(probe, target, trusted, targetCredentials, jumpPlan);
}

function titleMessage([title, message]: [string, string]): { title: string; message: string } {
  return { title, message };
}

function connectProbe(probe: Probe, target: Target, trusted: TrustForTarget | null, credentials: TargetCredentials, jumpPlan: JumpPlan | null): Promise<ProbeAnswer> {
  return new Promise((resolve) => {
    const attempt = Symbol();
    probe.attempt = attempt;
    probe.isConnected = false;
    let answered = false;
    let timer: NodeJS.Timeout | undefined;
    let phase: 'jump' | 'channel' | 'target' = jumpPlan ? 'jump' : 'target';
    const isCurrent = () => probe.attempt === attempt;
    const finish = (answer: ProbeAnswer) => {
      if (answered) return;
      answered = true;
      if (timer) clearTimeout(timer);
      if (answer.status !== 'connected' && isCurrent()) stopClient(probe);
      resolve(answer);
    };
    const fail = (title: string, message: string) => finish({ status: 'failed', title, message });
    const failPair = ([title, message]: [title: string, message: string]) => fail(title, message);
    const targetOnRefused: OnRefused = (reason) => {
      if (reason === 'not allowed') fail('Could not sign in', `${target.host} does not allow signing in with a password. Choose Private key in Edit server.`);
      else if (reason === 'more asked') fail('This sign-in is not supported yet', secondStepMessage(target.host, target.auth));
      else if (target.auth === 'password') fail('Could not sign in', 'The server did not accept this password.');
      else if (target.auth === 'key') fail('Could not sign in', `${target.host} refused the key ${target.keyPath} for the user ${target.user}.`);
      else fail('Could not sign in', agentRefusedMessage(target.host, target.user));
    };

    const deadline = Date.now() + CONNECT_TIMEOUT;
    const remaining = () => Math.max(1, deadline - Date.now());
    timer = setTimeout(() => {
      if (jumpPlan && (phase === 'jump' || phase === 'channel')) failPair(jumpUnreachable(Object.assign(new Error('timeout'), { level: 'client-timeout' }), jumpPlan.jump));
      else fail('Could not reach the server', `${target.host} did not answer on port ${target.port}. Check the address, your network and any VPN.`);
    }, CONNECT_TIMEOUT);

    const attachTarget = (channel?: ClientChannel) => {
      phase = 'target';
      const client = new Client();
      probe.client = client;
      client.on('error', (error) => {
        if (answered) {
          if (isCurrent()) stopClient(probe);
          return;
        }
        failPair(explain(error, target));
      });
      client.on('close', () => {
        if (!answered) {
          failPair(explain(new Error('The server closed the connection.'), target));
          return;
        }
        if (isCurrent()) stopClient(probe);
      });
      client.on('ready', () => {
        if (answered || !isCurrent() || probe.client !== client) return;
        answered = true;
        if (timer) clearTimeout(timer);
        client.setNoDelay(true);
        probe.isConnected = true;
        probe.pending = null;
        resolve({ status: 'connected' });
      });
      const authHandler =
        credentials.auth === 'key'
          ? signInWithKey(target.user, credentials.key, targetOnRefused)
          : credentials.auth === 'agent'
            ? signInWithAgent(target.user, credentials.agent, targetOnRefused)
            : signInWithPassword(target.user, credentials.password, targetOnRefused);
      client.connect({
        ...(channel ? { sock: channel } : {}),
        host: target.host,
        port: target.port,
        username: target.user,
        authHandler,
        readyTimeout: remaining(),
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
    };

    if (jumpPlan) {
      const { jump, identity, auth } = jumpPlan;
      const jumpClient = new Client();
      probe.jumpClient = jumpClient;
      let isMismatch = false;
      const jumpOnRefused: OnRefused = (reason) => {
        if (answered) return;
        if (reason === 'not allowed') failPair(jumpNotAllowed(jump));
        else if (reason === 'more asked') failPair(jumpSecondStep(jump));
        else if (auth.auth === 'password') finish({ status: 'jump-secret', kind: 'password', isWrong: true, identity });
        else if (auth.auth === 'key') failPair(jumpKeyRefused(jump));
        else failPair(jumpAgentRefused(jump));
      };
      jumpClient.on('error', (error) => {
        if (answered) {
          if (isCurrent()) stopClient(probe);
          return;
        }
        if (isMismatch) failPair(jumpChangedFingerprint(jump));
        else if (error.level === 'agent') failPair(jumpAgentFailure(jump));
        else failPair(jumpUnreachable(error, jump));
      });
      jumpClient.on('close', () => {
        if (!answered) {
          failPair(jumpClosed(jump));
          return;
        }
        if (isCurrent()) stopClient(probe);
      });
      jumpClient.on('ready', () => {
        if (answered || !isCurrent() || probe.jumpClient !== jumpClient) return;
        jumpClient.setNoDelay(true);
        phase = 'channel';
        jumpClient.forwardOut('127.0.0.1', 0, target.host, target.port, (error, channel) => {
          if (!isCurrent()) {
            channel?.close();
            return;
          }
          if (error) {
            failPair(jumpUnreachable(error, jump));
            return;
          }
          probe.jumpChannel = channel;
          channel.on('error', (channelError: Error) => {
            if (!answered) failPair(jumpUnreachable(channelError, jump));
            else if (isCurrent()) stopClient(probe);
          });
          channel.on('close', () => {
            if (!answered) failPair(jumpClosed(jump));
            else if (isCurrent()) stopClient(probe);
          });
          attachTarget(channel);
        });
      });
      const jumpHandler =
        auth.auth === 'key'
          ? signInWithKey(jump.user, auth.key, jumpOnRefused)
          : auth.auth === 'agent'
            ? signInWithAgent(jump.user, auth.agent, jumpOnRefused)
            : signInWithPassword(jump.user, auth.password, jumpOnRefused);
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
          if (jump.trust?.fingerprint === fingerprint) return true;
          isMismatch = true;
          return false;
        },
      });
      return;
    }

    attachTarget();
  });
}

export async function listProbe(request: ProbeListRequest): Promise<ListAnswer> {
  const probe = probes.get(request.probe);
  if (!probe || !probe.isConnected || !probe.client || !probe.target) throw new ServiceError('STALE', 'This test connection has ended. Test again.');
  touch(probe);
  const { host, user } = probe.target;
  return listThrough(probe, () => probe.isConnected, { host, user }, request.path || '~', 'This test connection has ended. Test again.');
}
