import { afterAll, beforeAll, expect, test } from 'bun:test';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ssh2, { type Connection as ServerConnection } from 'ssh2';
import type { ListAnswer, ProbeAnswer, ProbeStartRequest, State } from '../../src/contract.ts';
import { startFakeAgent, startProxy, startSecondStepServer, startService, startSshd, stopServices, temporaryFolder, type Service, type Sshd } from './harness.ts';

const PASSWORD = 'correct horse';
const KEY_PASSPHRASE = 'open sesame';
let sshd: Sshd;
let service: Service;
let agent: Awaited<ReturnType<typeof startFakeAgent>>;

beforeAll(async () => {
  sshd = await startSshd();
  agent = await startFakeAgent({ keys: [sshd.keyPath] });
  service = await startService(undefined, { agentSocket: agent.socket });
}, 120_000);

afterAll(() => {
  stopServices();
  agent.stop();
  sshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
});

const started = (fields: Partial<ProbeStartRequest> & Pick<ProbeStartRequest, 'probe'>) =>
  service.post<ProbeAnswer>('/probe/start', {
    id: 'not-saved',
    host: '127.0.0.1',
    port: sshd.port,
    user: 'deploy',
    auth: 'key',
    keyPath: sshd.keyPath,
    secret: { kind: 'none' },
    acceptFingerprint: null,
    ...fields,
  });

const listed = (probe: string, path: string) => service.post<ListAnswer>('/probe/list', { probe, path });
const close = (probe: string) => service.post('/probe/close', { probe });
const savedIds = async () => (await service.post<State>('/state', { directory: null })).body.servers.map(({ id }) => id);
const kept = (id: string) => (existsSync(join(service.keyring, id)) ? readFileSync(join(service.keyring, id), 'utf8') : null);

test('a typed password test trusts, signs in and browses without saving the server or the password', async () => {
  const authAttempts = () => sshd.log().match(/Accepted|Failed|Postponed/g)?.length ?? 0;
  const beforeAuth = authAttempts();
  const first = await started({ probe: 'typed', id: 'not-saved', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'typed', value: PASSWORD } });
  expect(first.status).toBe(200);
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  expect(first.body.fingerprint).toMatch(/^SHA256:[\w+/]{43}$/);
  expect(first.body.trusted).toBeNull();
  // Nothing is sent, saved or asked before the fingerprint is trusted.
  expect(authAttempts()).toBe(beforeAuth);
  expect(await savedIds()).not.toContain('not-saved');
  expect(kept('not-saved')).toBeNull();
  expect(existsSync(join(service.dataFolder, 'servers.json')) ? readFileSync(join(service.dataFolder, 'servers.json'), 'utf8') : '').not.toContain(PASSWORD);

  expect((await started({ probe: 'typed', id: 'not-saved', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'typed', value: PASSWORD }, acceptFingerprint: 'SHA256:wrong' })).body.error?.code).toBe('STALE');
  const trusted = await started({ probe: 'typed', id: 'not-saved', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'typed', value: PASSWORD }, acceptFingerprint: first.body.fingerprint });
  expect(trusted.body).toEqual({ status: 'connected' });
  expect(kept('not-saved')).toBeNull();
  expect(await savedIds()).not.toContain('not-saved');
  expect(existsSync(join(service.dataFolder, 'servers.json')) ? readFileSync(join(service.dataFolder, 'servers.json'), 'utf8') : '').not.toContain(PASSWORD);

  const listing = await listed('typed', '/srv/files');
  expect(listing.status).toBe(200);
  expect(listing.body.path).toBe('/srv/files');
  expect(listing.body.entries.map(({ name }) => name)).toContain('sub');
  expect((await listed('typed', '')).body.path).toBe('/home/admin');
  expect((await listed('typed', '/srv/nothing')).body.error).toEqual({ code: 'NOT_FOUND', message: 'There is no folder at /srv/nothing.' });
  expect((await listed('typed', '/srv/files/locked')).body.error?.code).toBe('DENIED');

  await close('typed');
  expect((await listed('typed', '/srv/files')).body.error?.code).toBe('STALE');
  expect(authAttempts()).toBe(beforeAuth + 1);
});

test('a test signs in again with a second password, and keeps the fingerprint trusted in the form', async () => {
  const first = await started({ probe: 'retry', id: 'retry', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'typed', value: 'wrong' } });
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  const failed = await started({ probe: 'retry', id: 'retry', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'typed', value: 'wrong' }, acceptFingerprint: first.body.fingerprint });
  expect(failed.body).toEqual({ status: 'failed', title: 'Could not sign in', message: 'The server did not accept this password.' });
  // The fingerprint trusted for this host and port is not asked again.
  const connected = await started({ probe: 'retry', id: 'retry', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'typed', value: PASSWORD } });
  expect(connected.body).toEqual({ status: 'connected' });
  await close('retry');
});

test('a tested server saves the trusted fingerprint, and its next connection does not ask', async () => {
  const first = await started({ probe: 'save-trust', id: 'tested' });
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  expect((await started({ probe: 'save-trust', id: 'tested', acceptFingerprint: first.body.fingerprint })).body).toEqual({ status: 'connected' });
  expect(await savedIds()).not.toContain('tested');

  await service.save({ id: 'tested', port: sshd.port, keyPath: sshd.keyPath, probe: 'save-trust' });
  const saved = await service.server('tested');
  expect(saved.trust?.fingerprint).toBe(first.body.fingerprint);
  expect(saved.trust?.at).toBeGreaterThan(0);
  await close('save-trust');
  await service.connect('tested');
  expect((await service.settled('tested')).connection.status).toBe('connected');
});

test('a saved password is used only for its own server and user, and a refused keyring asks for it', async () => {
  await service.save({ id: 'saved-password', port: sshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: PASSWORD } });
  const first = await started({ probe: 'saved', id: 'saved-password', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'saved' } });
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  expect((await started({ probe: 'saved', id: 'saved-password', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'saved' }, acceptFingerprint: first.body.fingerprint })).body).toEqual({ status: 'connected' });
  expect(kept('saved-password')).toBe(PASSWORD);
  await close('saved');

  const otherUser = await started({ probe: 'saved-other', id: 'saved-password', user: 'deploy', auth: 'password', keyPath: '', secret: { kind: 'saved' } });
  expect(otherUser.status).toBe(400);
  expect(otherUser.body.error?.fields).toEqual({ secret: 'Type the password to test.' });

  writeFileSync(join(service.keyring, 'locked'), '');
  try {
    const locked = await started({ probe: 'saved-locked', id: 'saved-password', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'saved' } });
    expect(locked.status).toBe(400);
    expect(locked.body.error?.fields).toEqual({ secret: 'Type the password to test.' });
  } finally {
    rmSync(join(service.keyring, 'locked'));
  }
  expect(kept('saved-password')).toBe(PASSWORD);
});

test('a locked passphrase, a missing key and an unreachable port say what failed and store nothing', async () => {
  const noSecret = await started({ probe: 'key-missing', user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'none' } });
  expect(noSecret.status).toBe(400);
  expect(noSecret.body.error?.fields).toEqual({ secret: 'Type the password to test.' });
  const pub = await started({ probe: 'key-pub', keyPath: `${sshd.keyPath}.pub` });
  expect(pub.status).toBe(200);
  expect(pub.body.status).toBe('trust');
  await close('key-pub');

  const folder = temporaryFolder();
  const orphan = join(folder, 'orphan.pub');
  writeFileSync(orphan, readFileSync(`${sshd.keyPath}.pub`));
  try {
    const notKey = await started({ probe: 'key-bad', keyPath: orphan });
    expect(notKey.status).toBe(400);
    expect(notKey.body.error?.fields).toEqual({
      keyPath: 'No private key matches this public key. Put the private key beside the public key, or choose the private key instead.',
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }

  const noPassphrase = await started({ probe: 'key-locked-none', keyPath: sshd.lockedKeyPath, secret: { kind: 'none' } });
  expect(noPassphrase.status).toBe(400);
  expect(noPassphrase.body.error?.fields).toEqual({ secret: 'Type the passphrase to test.' });
  const wrong = await started({ probe: 'key-locked-wrong', keyPath: sshd.lockedKeyPath, secret: { kind: 'typed', value: 'no' } });
  expect(wrong.body).toEqual({ status: 'failed', title: 'Could not read the key', message: `The passphrase did not open ${sshd.lockedKeyPath}.` });
  const right = await started({ probe: 'key-locked-right', keyPath: sshd.lockedKeyPath, secret: { kind: 'typed', value: KEY_PASSPHRASE } });
  if (right.body.status !== 'trust') throw new Error(JSON.stringify(right.body));
  expect(kept('key-locked-right')).toBeNull();
  await close('key-locked-right');

  const unreachable = await started({ probe: 'unreachable', port: 1 });
  expect(unreachable.body).toMatchObject({ status: 'failed', title: 'Could not reach the server', message: expect.stringContaining('on port 1') });
});

test('a probe leaves an open connection and its terminal alone', async () => {
  const live = await service.open(sshd, { id: 'live' });
  const shell = live.shell?.id ?? '';
  const first = await started({ probe: 'live-probe', user: 'deploy' });
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  expect((await started({ probe: 'live-probe', user: 'deploy', acceptFingerprint: first.body.fingerprint })).body).toEqual({ status: 'connected' });
  const during = await service.server('live');
  expect(during.connection.status).toBe('connected');
  expect(during.shell?.id).toBe(shell);
  await close('live-probe');
  await service.type('live', shell, 'echo still-$((20+22))\r');
  expect(await service.output('live', shell, /still-42/)).toContain('still-42');
  expect((await service.server('live')).connection.status).toBe('connected');
});

test('a changed host key is shown with the old one, and only saving with the probe updates trust', async () => {
  const other = await startSshd();
  try {
    const live = await service.open(other, { id: 'changed-key' });
    const shell = live.shell?.id ?? '';
    other.exec('sh', '-c', 'rm /etc/ssh/ssh_host_*; ssh-keygen -A');
    await other.reload();
    const before = other.log().match(/Accepted|Failed|Postponed/g)?.length ?? 0;
    const asked = await service.post<ProbeAnswer>('/probe/start', {
      id: 'changed-key',
      probe: 'changed-key-probe',
      host: '127.0.0.1',
      port: other.port,
      user: 'deploy',
      auth: 'key',
      keyPath: other.keyPath,
      secret: { kind: 'none' },
      acceptFingerprint: null,
    });
    if (asked.body.status !== 'trust') throw new Error(JSON.stringify(asked.body));
    expect(asked.body.trusted?.fingerprint).toBe(live.trust?.fingerprint);
    expect(asked.body.fingerprint).not.toBe(asked.body.trusted?.fingerprint);
    expect(other.log().match(/Accepted|Failed|Postponed/g)?.length).toBe(before);
    // The old fingerprint is not the pending question.
    expect((await service.post('/probe/start', { id: 'changed-key', probe: 'changed-key-probe', host: '127.0.0.1', port: other.port, user: 'deploy', auth: 'key', keyPath: other.keyPath, secret: { kind: 'none' }, acceptFingerprint: asked.body.trusted?.fingerprint })).body.error?.code).toBe('STALE');
    expect((await service.post<ProbeAnswer>('/probe/start', { id: 'changed-key', probe: 'changed-key-probe', host: '127.0.0.1', port: other.port, user: 'deploy', auth: 'key', keyPath: other.keyPath, secret: { kind: 'none' }, acceptFingerprint: asked.body.fingerprint })).body).toEqual({ status: 'connected' });
    // Still the old trust until Save.
    expect((await service.server('changed-key')).trust?.fingerprint).toBe(live.trust?.fingerprint);
    await service.save({ id: 'changed-key', port: other.port, keyPath: other.keyPath, probe: 'changed-key-probe' });
    expect((await service.server('changed-key')).trust?.fingerprint).toBe(asked.body.fingerprint);
    expect((await service.server('changed-key')).shell?.id).toBe(shell);
    await close('changed-key-probe');
  } finally {
    other.stop();
  }
}, 90_000);

const agentStarted = (fields: Partial<ProbeStartRequest> & Pick<ProbeStartRequest, 'probe'>) =>
  started({ id: 'not-saved', auth: 'agent', keyPath: '', secret: { kind: 'none' }, ...fields });

test('an agent probe asks for host trust before using the agent, then connects and lists folders', async () => {
  const identitiesBefore = agent.identityRequests;
  const signsBefore = agent.signRequests;
  const first = await agentStarted({ probe: 'agent-probe' });
  expect(first.status).toBe(200);
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  expect({ identities: agent.identityRequests, signs: agent.signRequests }).toEqual({ identities: identitiesBefore, signs: signsBefore });
  expect(await savedIds()).not.toContain('not-saved');
  const connected = await agentStarted({ probe: 'agent-probe', acceptFingerprint: first.body.fingerprint });
  expect(connected.body).toEqual({ status: 'connected' });
  expect(agent.identityRequests).toBeGreaterThan(identitiesBefore);
  expect(agent.signRequests).toBeGreaterThan(signsBefore);
  const listing = await listed('agent-probe', '/srv/files');
  expect(listing.status).toBe(200);
  expect(listing.body.entries.map(({ name }) => name)).toContain('sub');
  expect(kept('not-saved')).toBeNull();
  expect(await savedIds()).not.toContain('not-saved');
  await close('agent-probe');
});

test('an agent probe reconnects on every try, so keys removed from the agent fail it without touching an open connection', async () => {
  const first = await agentStarted({ probe: 'agent-fresh' });
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  expect((await agentStarted({ probe: 'agent-fresh', acceptFingerprint: first.body.fingerprint })).body).toEqual({ status: 'connected' });
  await service.save({ id: 'agent-live', port: sshd.port, user: 'deploy', auth: 'agent', keyPath: '', secret: { kind: 'forget' } });
  await service.connect('agent-live');
  const question = await service.settled('agent-live');
  if (question.connection.status === 'trust') await service.post('/trust', { id: 'agent-live', fingerprint: question.connection.fingerprint });
  const live = await service.settled('agent-live', 'connected');
  const shell = live.shell?.id ?? '';
  agent.setKeys([]);
  try {
    const failed = await agentStarted({ probe: 'agent-fresh' });
    expect(failed.body).toEqual({
      status: 'failed',
      title: 'Could not sign in',
      message: '127.0.0.1 did not accept any key from the SSH agent for the user deploy. Load the right key in the agent, or choose Private key in Edit server.',
    });
    expect((await listed('agent-fresh', '/srv/files')).body.error?.code).toBe('STALE');
    expect((await service.server('agent-live')).connection.status).toBe('connected');
    await service.type('agent-live', shell, 'echo live-$((20+22))\r');
    expect(await service.output('agent-live', shell, /live-42/)).toContain('live-42');
  } finally {
    agent.setKeys([sshd.keyPath]);
  }
  const restored = await agentStarted({ probe: 'agent-fresh' });
  expect(restored.body).toEqual({ status: 'connected' });
  await close('agent-fresh');
});

test('an unreachable agent after a successful probe closes the old probe and keeps form trust', async () => {
  const folder = temporaryFolder();
  const socketPath = join(folder, 'agent.sock');
  let probeAgent = await startFakeAgent({ keys: [sshd.keyPath], socketPath });
  const probeService = await startService(temporaryFolder(), { agentSocket: socketPath });
  try {
    const first = await probeService.post<ProbeAnswer>('/probe/start', {
      id: 'not-saved',
      probe: 'agent-gone',
      host: '127.0.0.1',
      port: sshd.port,
      user: 'deploy',
      auth: 'agent',
      keyPath: '',
      secret: { kind: 'none' },
      acceptFingerprint: null,
    });
    if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
    const fingerprint = first.body.fingerprint;
    expect((await probeService.post<ProbeAnswer>('/probe/start', { id: 'not-saved', probe: 'agent-gone', host: '127.0.0.1', port: sshd.port, user: 'deploy', auth: 'agent', keyPath: '', secret: { kind: 'none' }, acceptFingerprint: fingerprint })).body).toEqual({ status: 'connected' });
    expect((await probeService.post<ListAnswer>('/probe/list', { probe: 'agent-gone', path: '/srv/files' })).status).toBe(200);
    probeAgent.stop();
    const failed = await probeService.post<ProbeAnswer>('/probe/start', { id: 'not-saved', probe: 'agent-gone', host: '127.0.0.1', port: sshd.port, user: 'deploy', auth: 'agent', keyPath: '', secret: { kind: 'none' }, acceptFingerprint: null });
    expect(failed.body).toEqual({
      status: 'failed',
      title: 'Could not use the SSH agent',
      message: 'The SSH agent is not running, or it cannot be reached. Start it and load your key, or choose Private key in Edit server.',
    });
    expect((await probeService.post<ListAnswer>('/probe/list', { probe: 'agent-gone', path: '/srv/files' })).body.error?.code).toBe('STALE');
    probeAgent = await startFakeAgent({ keys: [sshd.keyPath], socketPath });
    expect((await probeService.post<ProbeAnswer>('/probe/start', { id: 'not-saved', probe: 'agent-gone', host: '127.0.0.1', port: sshd.port, user: 'deploy', auth: 'agent', keyPath: '', secret: { kind: 'none' }, acceptFingerprint: null })).body).toEqual({ status: 'connected' });
    await probeService.post('/probe/close', { probe: 'agent-gone' });
  } finally {
    probeAgent.stop();
    probeService.stop();
    rmSync(probeService.dataFolder, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a probe against a held agent signature times out and closes its agent socket', async () => {
  const holdAgent = await startFakeAgent({ keys: [sshd.keyPath], sign: 'hold' });
  const holdService = await startService(temporaryFolder(), { agentSocket: holdAgent.socket });
  try {
    const first = await holdService.post<ProbeAnswer>('/probe/start', {
      id: 'not-saved',
      probe: 'agent-hold',
      host: '127.0.0.1',
      port: sshd.port,
      user: 'deploy',
      auth: 'agent',
      keyPath: '',
      secret: { kind: 'none' },
      acceptFingerprint: null,
    });
    if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
    const failed = await holdService.post<ProbeAnswer>('/probe/start', {
      id: 'not-saved',
      probe: 'agent-hold',
      host: '127.0.0.1',
      port: sshd.port,
      user: 'deploy',
      auth: 'agent',
      keyPath: '',
      secret: { kind: 'none' },
      acceptFingerprint: first.body.fingerprint,
    });
    expect(failed.body).toMatchObject({ status: 'failed', title: 'Could not reach the server', message: expect.stringContaining('did not answer on port') });
    expect(holdAgent.signRequests).toBeGreaterThan(0);
    for (const start = Date.now(); holdAgent.openSockets !== 0; await Bun.sleep(10)) {
      if (Date.now() - start > 2000) throw new Error(`the agent socket stayed open: ${holdAgent.openSockets}`);
    }
    holdAgent.release();
    expect((await holdService.post<ListAnswer>('/probe/list', { probe: 'agent-hold', path: '/srv/files' })).body.error?.code).toBe('STALE');
  } finally {
    holdAgent.stop();
    holdService.stop();
    rmSync(holdService.dataFolder, { recursive: true, force: true });
  }
}, 20_000);

test('a probe closes its agent socket when the server closes during a held signature', async () => {
  const holdAgent = await startFakeAgent({ keys: [sshd.keyPath], sign: 'hold' });
  const current: { client: ServerConnection | null } = { client: null };
  const server = new ssh2.Server({ hostKeys: [ssh2.utils.generateKeyPairSync('ed25519').private] }, (client) => {
    current.client = client;
    client
      .on('authentication', (context) => {
        if (context.method === 'none') return context.reject(['publickey']);
        if (context.method === 'publickey') {
          if (!context.signature) {
            context.accept();
            return;
          }
          context.accept();
          return;
        }
        context.reject(['publickey']);
      })
      .on('error', () => {});
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  const port = address.port;
  const holdService = await startService(temporaryFolder(), { agentSocket: holdAgent.socket });
  try {
    const request = (acceptFingerprint: string | null) => ({
      id: 'not-saved',
      probe: 'agent-server-close',
      host: '127.0.0.1',
      port,
      user: 'deploy',
      auth: 'agent' as const,
      keyPath: '',
      secret: { kind: 'none' as const },
      acceptFingerprint,
    });
    const first = await holdService.post<ProbeAnswer>('/probe/start', request(null));
    if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
    const signsBefore = holdAgent.signRequests;
    const pending = holdService.post<ProbeAnswer>('/probe/start', request(first.body.fingerprint));
    for (const start = Date.now(); holdAgent.signRequests === signsBefore || current.client === null; await Bun.sleep(10)) {
      if (Date.now() - start > 5000) throw new Error('the agent sign request did not start');
    }
    current.client.end();
    const failed = await pending;
    expect(failed.body.status).toBe('failed');
    for (const start = Date.now(); holdAgent.openSockets !== 0; await Bun.sleep(10)) {
      if (Date.now() - start > 2000) throw new Error(`the agent socket stayed open: ${holdAgent.openSockets}`);
    }
    holdAgent.release();
    expect((await holdService.post<ListAnswer>('/probe/list', { probe: 'agent-server-close', path: '/srv/files' })).body.error?.code).toBe('STALE');
  } finally {
    holdAgent.stop();
    holdService.stop();
    server.close();
    rmSync(holdService.dataFolder, { recursive: true, force: true });
  }
});

const jumpProbe = (probe: string, jumpId: string | null, fields: Partial<ProbeStartRequest> = {}): ProbeStartRequest => ({
  id: 'not-saved',
  probe,
  host: '127.0.0.1',
  port: sshd.port,
  user: 'deploy',
  auth: 'key',
  keyPath: sshd.keyPath,
  secret: { kind: 'none' },
  acceptFingerprint: null,
  jumpId,
  jumpSecret: { kind: 'none' },
  ...fields,
});

const trustJumpKey = async (id: string, port: number, keyPath: string) => {
  await service.save({ id, name: id, port, user: 'deploy', keyPath, secret: { kind: 'forget' } });
  await service.connect(id);
  let current = await service.settled(id);
  if (current.connection.status === 'trust') await service.post('/trust', { id, fingerprint: current.connection.fingerprint });
  expect((await service.settled(id, 'connected')).connection.status).toBe('connected');
  await service.post('/disconnect', { id });
};

test('a probe through a trusted jump asks target trust, lists folders and opens a fresh jump every time', async () => {
  const jump = await startSshd();
  try {
    await trustJumpKey('probe-jump-a', jump.port, jump.keyPath);
    const first = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-a-1', 'probe-jump-a'));
    expect(first.body.status).toBe('trust');
    if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
    const acceptedBefore = jump.log().match(/Accepted/g)?.length ?? 0;
    const connected = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-a-1', 'probe-jump-a', { acceptFingerprint: first.body.fingerprint }));
    expect(connected.body).toEqual({ status: 'connected' });
    const listing = await listed('probe-jump-a-1', '/srv/files');
    expect(listing.status).toBe(200);
    expect(listing.body.entries.map(({ name }) => name)).toContain('sub');
    const acceptedAfterOne = jump.log().match(/Accepted/g)?.length ?? 0;
    expect(acceptedAfterOne).toBeGreaterThan(acceptedBefore);
    const again = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-a-1', 'probe-jump-a'));
    expect(again.body).toEqual({ status: 'connected' });
    expect(jump.log().match(/Accepted/g)?.length ?? 0).toBeGreaterThan(acceptedAfterOne);
    expect((await service.server('probe-jump-a')).connection.status).toBe('idle');

    await service.save({ id: 'probe-jump-untrusted', name: 'probe-jump-untrusted', port: jump.port, user: 'deploy', keyPath: jump.keyPath, secret: { kind: 'forget' } });
    const untrusted = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-untrusted', 'probe-jump-untrusted'));
    expect(untrusted.body).toEqual({ status: 'failed', title: 'Jump host is not trusted', message: 'Open probe-jump-untrusted and connect once to trust it before using it as a jump host.' });

    const missing = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-missing', 'probe-jump-missing'));
    expect(missing.body).toMatchObject({ status: 'failed', title: 'Jump host not found' });

    await service.save({ id: 'probe-jump-chain', name: 'probe-jump-chain', port: sshd.port, user: 'deploy', keyPath: sshd.keyPath, jumpId: 'probe-jump-a', secret: { kind: 'forget' } });
    const chained = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-chain', 'probe-jump-chain'));
    expect(chained.body).toMatchObject({ status: 'failed', title: 'Could not use the jump host' });
    if (chained.body.status === 'failed') expect(chained.body.message).toContain('probe-jump-chain');

    await close('probe-jump-a-1');
    await close('probe-jump-untrusted');
    await close('probe-jump-missing');
    await close('probe-jump-chain');
  } finally {
    jump.stop();
  }
}, 30_000);

test('a probe jump password is checked against the current jump identity and never saved', async () => {
  const jump = await startSshd();
  try {
    await service.save({ id: 'probe-jump-pass', name: 'probe-jump-pass', port: jump.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
    await service.connect('probe-jump-pass');
    let state = await service.settled('probe-jump-pass');
    if (state.connection.status !== 'secret') throw new Error(JSON.stringify(state.connection));
    await service.post('/connect', { id: 'probe-jump-pass', secret: { value: PASSWORD, isSaved: false }, challenge: state.connection.challenge });
    state = await service.settled('probe-jump-pass');
    if (state.connection.status === 'trust') await service.post('/trust', { id: 'probe-jump-pass', fingerprint: state.connection.fingerprint });
    expect((await service.settled('probe-jump-pass', 'connected')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'probe-jump-pass' });

    const targetAuthBefore = sshd.log().match(/Accepted|Failed|Postponed/g)?.length ?? 0;
    const asked = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-pass-1', 'probe-jump-pass'));
    expect(asked.body).toMatchObject({ status: 'jump-secret', kind: 'password', isWrong: false });
    if (asked.body.status !== 'jump-secret') throw new Error(JSON.stringify(asked.body));
    const identity = asked.body.identity;
    expect(kept('probe-jump-pass')).toBeNull();
    expect(sshd.log().match(/Accepted|Failed|Postponed/g)?.length ?? 0).toBe(targetAuthBefore);

    const wrong = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-pass-1', 'probe-jump-pass', { jumpSecret: { kind: 'typed', value: 'wrong', identity } }));
    expect(wrong.body).toEqual({ status: 'jump-secret', kind: 'password', isWrong: true, identity });
    expect(kept('probe-jump-pass')).toBeNull();

    const right = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-pass-1', 'probe-jump-pass', { jumpSecret: { kind: 'typed', value: PASSWORD, identity } }));
    expect(right.body.status).toBe('trust');
    if (right.body.status !== 'trust') throw new Error(JSON.stringify(right.body));
    expect(kept('probe-jump-pass')).toBeNull();
    const connected = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-pass-1', 'probe-jump-pass', { acceptFingerprint: right.body.fingerprint, jumpSecret: { kind: 'typed', value: PASSWORD, identity } }));
    expect(connected.body).toEqual({ status: 'connected' });
    expect(kept('probe-jump-pass')).toBeNull();
    await close('probe-jump-pass-1');

    await service.save({ id: 'probe-jump-pass', name: 'probe-jump-pass', port: jump.port, user: 'deploy', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
    const edited = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-pass-2', 'probe-jump-pass', { jumpSecret: { kind: 'typed', value: PASSWORD, identity } }));
    expect(edited.body).toMatchObject({ status: 'jump-secret', kind: 'password', isWrong: false });
    if (edited.body.status !== 'jump-secret') throw new Error(JSON.stringify(edited.body));
    expect(edited.body.identity).not.toBe(identity);
    await close('probe-jump-pass-2');
  } finally {
    jump.stop();
  }
}, 30_000);

test('probe jump failures name the jump host and the 8 second timer covers the jump', async () => {
  const jump = await startSshd();
  const second = await startSecondStepServer();
  const proxy = await startProxy(jump.port);
  try {
    await service.save({ id: 'probe-jump-second', name: 'probe-jump-second', port: second.port, user: 'deploy', keyPath: jump.keyPath, secret: { kind: 'forget' } });
    await service.connect('probe-jump-second');
    let state = await service.settled('probe-jump-second');
    if (state.connection.status === 'trust') await service.post('/trust', { id: 'probe-jump-second', fingerprint: state.connection.fingerprint });
    expect((await service.settled('probe-jump-second')).connection.status).toBe('failed');
    expect((await service.server('probe-jump-second')).trust).not.toBeNull();
    const secondStep = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-second', 'probe-jump-second'));
    expect(secondStep.body).toMatchObject({ status: 'failed', title: 'This sign-in is not supported yet' });
    if (secondStep.body.status === 'failed') {
      expect(secondStep.body.message).toContain('probe-jump-second');
      expect(secondStep.body.message).toContain('key');
    }
    await close('probe-jump-second');

    await trustJumpKey('probe-jump-timeout', proxy.port, jump.keyPath);
    void proxy.hold('service', 0);
    const started = Date.now();
    const timedOut = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-timeout', 'probe-jump-timeout'));
    const elapsed = Date.now() - started;
    expect(timedOut.body).toMatchObject({ status: 'failed', title: 'Could not reach the jump host' });
    if (timedOut.body.status === 'failed') {
      expect(timedOut.body.message).toContain('probe-jump-timeout');
      expect(timedOut.body.message).toContain('on port');
    }
    expect(elapsed).toBeGreaterThanOrEqual(7000);
    expect(elapsed).toBeLessThan(11_000);
    await close('probe-jump-timeout');
  } finally {
    proxy.stop();
    second.stop();
    jump.stop();
  }
}, 30_000);

test('a probe jump secret lookup gives up within 3 seconds and accepts a typed secret immediately', async () => {
  const jump = await startSshd();
  const hang = join(service.keyring, 'hang');
  try {
    await service.save({ id: 'probe-jump-hang', name: 'probe-jump-hang', port: jump.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: PASSWORD } });
    await service.connect('probe-jump-hang');
    let state = await service.settled('probe-jump-hang');
    if (state.connection.status === 'trust') await service.post('/trust', { id: 'probe-jump-hang', fingerprint: state.connection.fingerprint });
    expect((await service.settled('probe-jump-hang', 'connected')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'probe-jump-hang' });
    writeFileSync(hang, '');
    const started = Date.now();
    const timed = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-hang-1', 'probe-jump-hang'));
    const elapsed = Date.now() - started;
    expect(timed.status).toBe(200);
    expect(timed.body).toMatchObject({ status: 'jump-secret', kind: 'password', isWrong: false });
    expect(elapsed).toBeLessThan(5000);
    if (timed.body.status !== 'jump-secret') throw new Error(JSON.stringify(timed.body));
    rmSync(hang, { force: true });
    const typedStart = Date.now();
    const typed = await service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-hang-1', 'probe-jump-hang', { jumpSecret: { kind: 'typed', value: PASSWORD, identity: timed.body.identity } }));
    expect(typed.body.status).toBe('trust');
    expect(Date.now() - typedStart).toBeLessThan(2000);
    expect(kept('probe-jump-hang')).toBe(PASSWORD);
    await close('probe-jump-hang-1');
  } finally {
    rmSync(hang, { force: true });
    jump.stop();
  }
}, 20_000);

test('closing a probe during a held jump secret lookup aborts it and frees the server lock', async () => {
  const jump = await startSshd();
  const hang = join(service.keyring, 'hang');
  try {
    await service.save({ id: 'probe-jump-cancel', name: 'probe-jump-cancel', port: jump.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: PASSWORD } });
    await service.connect('probe-jump-cancel');
    let state = await service.settled('probe-jump-cancel');
    if (state.connection.status === 'trust') await service.post('/trust', { id: 'probe-jump-cancel', fingerprint: state.connection.fingerprint });
    expect((await service.settled('probe-jump-cancel', 'connected')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'probe-jump-cancel' });
    await service.save({ id: 'probe-cancel-save', name: 'probe-cancel-save', host: '127.0.0.1', port: sshd.port, user: 'deploy', auth: 'key', keyPath: sshd.keyPath, secret: { kind: 'keep' } });
    writeFileSync(hang, '');
    const pending = service.post<ProbeAnswer>('/probe/start', jumpProbe('probe-jump-cancel-probe', 'probe-jump-cancel'));
    let isHeld = false;
    for (let start = Date.now(); !isHeld; ) {
      if (Date.now() - start > 5000) throw new Error('the probe lookup did not hold the server lock');
      const attempt = await service.save({ id: 'probe-cancel-save', name: 'probe-cancel-save', host: '127.0.0.1', port: sshd.port, user: 'deploy', auth: 'key', keyPath: sshd.keyPath, secret: { kind: 'keep' } });
      if (attempt.status === 400 && attempt.body.error?.code === 'BUSY') isHeld = true;
      else await Bun.sleep(20);
    }
    const closeStart = Date.now();
    await service.post('/probe/close', { probe: 'probe-jump-cancel-probe' });
    expect(Date.now() - closeStart).toBeLessThan(1500);
    const saveStart = Date.now();
    const saved = await service.save({ id: 'probe-cancel-save', name: 'probe-cancel-save', host: '127.0.0.1', port: sshd.port, user: 'deploy', auth: 'key', keyPath: sshd.keyPath, secret: { kind: 'keep' } });
    expect(saved.status).toBe(200);
    expect(Date.now() - saveStart).toBeLessThan(1500);
    const answer = await pending;
    expect(answer.status).toBe(400);
    expect(answer.body.error?.code).toBe('STALE');
    rmSync(hang, { force: true });
    expect((await service.post('/server/remove', { id: 'probe-cancel-save' })).status).toBe(200);
  } finally {
    rmSync(hang, { force: true });
    jump.stop();
  }
}, 20_000);

test('a probe with a signed agent key followed by a second step reports the second-code message once', async () => {
  const server = await startSecondStepServer();
  try {
    agent.setKeys([sshd.keyPath]);
    const signsBefore = agent.signRequests;
    const first = await agentStarted({ probe: 'agent-second', port: server.port });
    if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
    const failed = await agentStarted({ probe: 'agent-second', port: server.port, acceptFingerprint: first.body.fingerprint });
    expect(failed.body).toEqual({
      status: 'failed',
      title: 'This sign-in is not supported yet',
      message: '127.0.0.1 asks for something besides the agent key, such as a second code.',
    });
    expect(agent.signRequests - signsBefore).toBe(1);
    expect(server.state).toEqual({ queries: 1, signed: 1, prompts: 0 });
    await close('agent-second');
  } finally {
    agent.setKeys([sshd.keyPath]);
    server.stop();
  }
});
