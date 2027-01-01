import { afterAll, beforeAll, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ssh2 from 'ssh2';
import type { ListAnswer, ProbeAnswer, ProbeStartRequest, SaveRequest, Server } from '../../src/contract.ts';
import { startProxy, startSecondStepServer, startService, startSshd, stopServices, type Service, type Sshd } from './harness.ts';

const PASSWORD = 'correct horse';

let jumpSshd: Sshd;
let targetSshd: Sshd;
let service: Service;

beforeAll(async () => {
  jumpSshd = await startSshd();
  targetSshd = await startSshd();
  service = await startService();
}, 120_000);

afterAll(() => {
  stopServices();
  jumpSshd.stop();
  targetSshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
});

const keptIn = (target: Service, id: string) => (existsSync(join(target.keyring, id)) ? readFileSync(join(target.keyring, id), 'utf8') : null);
const kept = (id: string) => keptIn(service, id);
const acceptedBy = (sshd: Sshd) => sshd.log().match(/Accepted|Failed|Postponed/g)?.length ?? 0;
const passwordAcceptedBy = (sshd: Sshd, user: string) => sshd.log().match(new RegExp(`Accepted password for ${user}`, 'g'))?.length ?? 0;

const connectTrusted = async (target: Service, id: string) => {
  await target.connect(id);
  const first = await target.settled(id);
  if (first.connection.status === 'trust') await target.post('/trust', { id, fingerprint: first.connection.fingerprint });
  return target.settled(id);
};

const trustServer = async (target: Service, sshd: Sshd, id: string, extra: Partial<SaveRequest> = {}) => {
  await target.save({ id, name: id, port: sshd.port, user: 'deploy', keyPath: sshd.keyPath, ...extra });
  return connectTrusted(target, id);
};

const trustPasswordServer = async (id: string, sshd: Sshd, user = 'admin') => {
  await service.save({ id, name: id, port: sshd.port, user, auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  await service.connect(id);
  let current = await service.settled(id);
  if (current.connection.status !== 'secret') throw new Error(JSON.stringify(current.connection));
  await service.post('/connect', { id, secret: { value: PASSWORD, isSaved: false }, challenge: current.connection.challenge });
  current = await service.settled(id);
  if (current.connection.status === 'trust') await service.post('/trust', { id, fingerprint: current.connection.fingerprint });
  current = await service.settled(id, 'connected');
  await service.post('/disconnect', { id });
  return current;
};

const probeRequest = (probe: string, fields: Partial<ProbeStartRequest> = {}): ProbeStartRequest => ({
  id: 'not-saved',
  probe,
  host: '127.0.0.1',
  port: targetSshd.port,
  user: 'deploy',
  auth: 'key',
  keyPath: targetSshd.keyPath,
  secret: { kind: 'none' },
  acceptFingerprint: null,
  jumpId: null,
  jumpSecret: { kind: 'none' },
  ...fields,
});

/** A server that accepts a connection and then never answers the shell request. */
async function startHoldingShellServer() {
  const state = { shells: 0, clients: 0 };
  const server = new ssh2.Server({ hostKeys: [ssh2.utils.generateKeyPairSync('ed25519').private] }, (client) => {
    state.clients += 1;
    client.on('close', () => {
      state.clients -= 1;
    });
    client.on('authentication', (context) => context.accept());
    client.on('session', (accept) => {
      const session = accept();
      session.on('pty', (done) => done?.());
      session.on('shell', () => {
        state.shells += 1;
      });
      session.on('exec', () => {
        state.shells += 1;
      });
    });
    client.on('error', () => {});
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  return { port: address.port, state, stop: () => server.close() };
}

/** A TCP port that accepts a connection and never says anything. */
async function startSilentTarget() {
  const state = { connections: 0 };
  const server = createServer((socket) => {
    state.connections += 1;
    socket.on('error', () => {});
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  return {
    port: address.port,
    state,
    stop: () => {
      server.close();
    },
  };
}

test('a target connects through a trusted jump server, runs a command and lists files', async () => {
  const jump = await trustServer(service, jumpSshd, 'jump-basic');
  expect(jump.connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-basic' });
  expect((await service.settled('jump-basic')).connection.status).toBe('idle');

  const saved = await service.save({
    id: 'target-basic',
    name: 'target-basic',
    port: targetSshd.port,
    user: 'deploy',
    auth: 'key',
    keyPath: targetSshd.keyPath,
    folder: '',
    jumpId: 'jump-basic',
    secret: { kind: 'forget' },
  });
  expect(saved.status).toBe(200);
  const connected = await connectTrusted(service, 'target-basic');
  expect(connected.connection.status).toBe('connected');
  const expectedHost = targetSshd.exec('hostname');
  const shell = connected.shell?.id ?? '';
  await service.type('target-basic', shell, `echo target-$(hostname)\r`);
  expect(await service.output('target-basic', shell, new RegExp(`target-${expectedHost}`))).toContain(`target-${expectedHost}`);
  const listing = await service.post<ListAnswer>('/files/list', { id: 'target-basic', path: '/srv/files' });
  expect(listing.status).toBe(200);
  expect(listing.body.entries.map(({ name }) => name)).toContain('sub');
  expect(jumpSshd.log()).toContain('Accepted');
  expect((await service.server('jump-basic')).connection.status).toBe('idle');
  await service.post('/disconnect', { id: 'target-basic' });
  expect((await service.settled('target-basic')).connection.status).toBe('idle');
  expect(kept('target-basic')).toBeNull();
});

test('a jump prompt names the jump host, rejects a wrong secret, never saves it, and survives target trust', async () => {
  await service.save({
    id: 'jump-password',
    name: 'jump-password',
    port: jumpSshd.port,
    user: 'admin',
    auth: 'password',
    keyPath: '',
    folder: '',
    secret: { kind: 'forget' },
  });
  await service.connect('jump-password');
  let current = await service.settled('jump-password');
  expect(current.connection).toMatchObject({ status: 'secret', isWrong: false, challenge: expect.any(String) });
  if (current.connection.status !== 'secret') throw new Error('expected password prompt');
  await service.post('/connect', { id: 'jump-password', secret: { value: PASSWORD, isSaved: false }, challenge: current.connection.challenge });
  current = await service.settled('jump-password');
  expect(current.connection.status).toBe('trust');
  if (current.connection.status === 'trust') await service.post('/trust', { id: 'jump-password', fingerprint: current.connection.fingerprint });
  expect((await service.settled('jump-password', 'connected')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-password' });
  expect(kept('jump-password')).toBeNull();

  await service.save({
    id: 'target-password-jump',
    name: 'target-password-jump',
    port: targetSshd.port,
    user: 'deploy',
    auth: 'key',
    keyPath: targetSshd.keyPath,
    folder: '',
    jumpId: 'jump-password',
    secret: { kind: 'forget' },
  });
  const targetBefore = acceptedBy(targetSshd);
  await service.connect('target-password-jump');
  current = await service.settled('target-password-jump');
  expect(current.connection).toMatchObject({ status: 'secret', isWrong: false, jump: { id: 'jump-password', name: 'jump-password' } });
  expect(acceptedBy(targetSshd)).toBe(targetBefore);
  if (current.connection.status !== 'secret') throw new Error('expected jump password prompt');
  const firstChallenge = current.connection.challenge;
  await service.post('/connect', { id: 'target-password-jump', secret: { value: 'wrong', isSaved: true }, challenge: firstChallenge });
  current = await service.settled('target-password-jump');
  expect(current.connection).toMatchObject({ status: 'secret', isWrong: true, jump: { id: 'jump-password' } });
  expect(kept('jump-password')).toBeNull();
  expect(acceptedBy(targetSshd)).toBe(targetBefore);
  if (current.connection.status !== 'secret') throw new Error('expected wrong jump password prompt');
  await service.post('/connect', { id: 'target-password-jump', secret: { value: PASSWORD, isSaved: true }, challenge: current.connection.challenge });
  current = await service.settled('target-password-jump');
  expect(current.connection.status).toBe('trust');
  if (current.connection.status === 'trust') await service.post('/trust', { id: 'target-password-jump', fingerprint: current.connection.fingerprint });
  current = await service.settled('target-password-jump', 'connected');
  expect(current.connection.status).toBe('connected');
  expect(kept('jump-password')).toBeNull();
  expect(kept('target-password-jump')).toBeNull();
  expect((await service.server('jump-password')).connection.status).toBe('idle');
  expect(acceptedBy(targetSshd)).toBeGreaterThan(targetBefore);
  await service.post('/disconnect', { id: 'target-password-jump' });
});

test('jump validation rejects untrusted, self, missing and chained jump servers', async () => {
  await service.save({ id: 'jump-untrusted', name: 'jump-untrusted', port: jumpSshd.port, user: 'deploy', auth: 'key', keyPath: jumpSshd.keyPath, folder: '', secret: { kind: 'keep' } });
  const untrusted = await service.save({ id: 'target-untrusted', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-untrusted', secret: { kind: 'forget' } });
  expect(untrusted.status).toBe(400);
  expect(untrusted.body.error?.fields).toEqual({ jumpId: 'Connect to jump-untrusted once to trust it before using it as a jump host.' });
  const self = await service.save({ id: 'self-jump', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'self-jump', secret: { kind: 'forget' } });
  expect(self.status).toBe(400);
  expect(self.body.error?.fields).toEqual({ jumpId: 'A server cannot use itself as its jump host.' });
  const missing = await service.save({ id: 'missing-jump-target', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'nope', secret: { kind: 'forget' } });
  expect(missing.status).toBe(400);
  expect(missing.body.error?.fields).toEqual({ jumpId: 'Choose a saved server as the jump host.' });
  await service.save({ id: 'jump-trusted-one', name: 'jump-trusted-one', port: jumpSshd.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
  expect((await connectTrusted(service, 'jump-trusted-one')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-trusted-one' });
  await service.save({ id: 'chain-one', name: 'chain-one', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-trusted-one', secret: { kind: 'forget' } });
  const chained = await service.save({ id: 'chain-two', name: 'chain-two', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'chain-one', secret: { kind: 'forget' } });
  expect(chained.status).toBe(400);
  expect(chained.body.error?.fields).toEqual({ jumpId: 'A jump host cannot use another jump host.' });
  const reverse = await service.save({ id: 'chain-one', name: 'chain-one', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-trusted-one', secret: { kind: 'forget' } });
  expect(reverse.status).toBe(200);
  const usedAsJump = await service.save({ id: 'jump-trusted-one', name: 'jump-trusted-one', port: jumpSshd.port, user: 'deploy', keyPath: jumpSshd.keyPath, jumpId: 'jump-basic', secret: { kind: 'forget' } });
  expect(usedAsJump.status).toBe(400);
  expect(usedAsJump.body.error?.fields).toEqual({ jumpId: 'This server is used as a jump host, so it cannot use another jump host.' });
});

test('removing a server used as a jump host is refused and names its dependents', async () => {
  await service.save({ id: 'jump-removable', name: 'jump-removable', port: jumpSshd.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
  expect((await connectTrusted(service, 'jump-removable')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-removable' });
  await service.save({ id: 'target-depends', name: 'target-depends', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-removable', secret: { kind: 'forget' } });
  const refused = await service.post('/server/remove', { id: 'jump-removable' });
  expect(refused.status).toBe(400);
  expect(refused.body.error).toMatchObject({ code: 'CONFLICT', message: 'This server is used as a jump host by target-depends. Change their Jump host first.' });
  expect((await service.server('jump-removable')).id).toBe('jump-removable');
  await service.save({ id: 'target-depends', name: 'target-depends', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: null, secret: { kind: 'forget' } });
  expect((await service.post('/server/remove', { id: 'jump-removable' })).status).toBe(200);
});

test('an untrusted jump fails without contacting the target, and a changed jump fingerprint fails until retrusted', async () => {
  const untrustedJump = 'jump-trust-state';
  await service.save({ id: untrustedJump, name: untrustedJump, port: jumpSshd.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
  expect((await connectTrusted(service, untrustedJump)).connection.status).toBe('connected');
  await service.post('/disconnect', { id: untrustedJump });
  await service.save({ id: 'target-trust-state', name: 'target-trust-state', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: untrustedJump, secret: { kind: 'forget' } });
  await service.save({ id: untrustedJump, name: untrustedJump, port: 1, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
  const targetBefore = acceptedBy(targetSshd);
  const failed = await connectTrusted(service, 'target-trust-state');
  expect(failed.connection).toEqual({
    status: 'failed',
    title: 'Jump host is not trusted',
    message: 'Open jump-trust-state and connect once to trust it before using it as a jump host.',
  });
  expect(acceptedBy(targetSshd)).toBe(targetBefore);

  const changed = await startSshd();
  try {
    await trustServer(service, changed, 'jump-changed-key');
    await service.post('/disconnect', { id: 'jump-changed-key' });
    await service.save({ id: 'target-changed-key', name: 'target-changed-key', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-changed-key', secret: { kind: 'forget' } });
    changed.exec('sh', '-c', 'rm /etc/ssh/ssh_host_*; ssh-keygen -A');
    await changed.reload();
    const changedResult = await connectTrusted(service, 'target-changed-key');
    expect(changedResult.connection).toMatchObject({ status: 'failed', title: 'Jump host fingerprint changed' });
  } finally {
    changed.stop();
  }
});

test('a jump that asks for a second sign-in step names the jump host and stops', async () => {
  const server = await startSecondStepServer();
  try {
    await service.save({ id: 'jump-second', name: 'jump-second', port: server.port, user: 'deploy', keyPath: targetSshd.keyPath, secret: { kind: 'forget' } });
    await service.connect('jump-second');
    const question = await service.settled('jump-second');
    expect(question.connection.status).toBe('trust');
    if (question.connection.status === 'trust') await service.post('/trust', { id: 'jump-second', fingerprint: question.connection.fingerprint });
    const failedJump = await service.settled('jump-second');
    expect(failedJump.connection).toMatchObject({ status: 'failed', title: 'This sign-in is not supported yet' });
    expect((await service.server('jump-second')).trust).not.toBeNull();
    await service.save({ id: 'target-second', name: 'target-second', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-second', secret: { kind: 'forget' } });
    const failed = await connectTrusted(service, 'target-second');
    expect(failed.connection).toEqual({
      status: 'failed',
      title: 'This sign-in is not supported yet',
      message: 'Jump host jump-second asks for something besides the key, such as a second code.',
    });
  } finally {
    server.stop();
  }
});

test('a slow server change makes a concurrent save return BUSY without side effects, and a retry works', async () => {
  const slow = join(service.keyring, 'slow');
  writeFileSync(slow, '');
  try {
    const first = service.save({ id: 'busy-first', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, secret: { kind: 'set', value: 'one' } });
    await Bun.sleep(100);
    const started = Date.now();
    const second = await service.save({ id: 'busy-second', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, secret: { kind: 'set', value: 'two' } });
    expect(second.status).toBe(400);
    expect(second.body.error).toMatchObject({ code: 'BUSY', message: 'Another server change is in progress. Try again.' });
    expect(Date.now() - started).toBeLessThan(500);
    expect((await first).status).toBe(200);
    rmSync(slow);
    expect((await service.save({ id: 'busy-second', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, secret: { kind: 'set', value: 'two' } })).status).toBe(200);
    expect(kept('busy-second')).toBe('two');
  } finally {
    if (existsSync(slow)) rmSync(slow);
  }
}, 20_000);

test('a delayed connection Save cannot overwrite a newer saved secret for the same identity', async () => {
  const slow = join(service.keyring, 'slow');
  await trustServer(service, targetSshd, 'revision-server');
  await service.post('/disconnect', { id: 'revision-server' });
  await service.save({ id: 'revision-server', name: 'revision-server', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  writeFileSync(slow, '');
  try {
    await service.connect('revision-server');
    let state = await service.settled('revision-server');
    expect(state.connection.status).toBe('secret');
    if (state.connection.status !== 'secret') throw new Error('expected password prompt');
    // Save a newer password while the slow keyring holds the server lock.
    const newer = service.save({ id: 'revision-server', name: 'revision-server', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: 'newer' } });
    await Bun.sleep(100);
    // Start an older connection with a typed password and Save ticked; its keepTyped waits for the lock.
    const older = await service.post('/connect', { id: 'revision-server', secret: { value: PASSWORD, isSaved: true }, challenge: state.connection.challenge });
    expect(older.status).toBe(200);
    await service.settled('revision-server', 'connected');
    rmSync(slow);
    expect((await newer).status).toBe(200);
    await Bun.sleep(500);
    expect(kept('revision-server')).toBe('newer');
  } finally {
    if (existsSync(slow)) rmSync(slow);
    await service.post('/disconnect', { id: 'revision-server' });
  }
}, 20_000);

test('a typed secret keeps its revision across a trust question, so a newer save survives', async () => {
  await service.save({ id: 'revision-trust-two', name: 'revision-trust-two', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  await service.connect('revision-trust-two', { value: PASSWORD, isSaved: true });
  let current = await service.settled('revision-trust-two');
  expect(current.connection.status).toBe('trust');
  await service.save({ id: 'revision-trust-two', name: 'revision-trust-two', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: 'newer' } });
  expect(kept('revision-trust-two')).toBe('newer');
  if (current.connection.status === 'trust') await service.post('/trust', { id: 'revision-trust-two', fingerprint: current.connection.fingerprint });
  current = await service.settled('revision-trust-two', 'connected');
  expect(current.connection.status).toBe('connected');
  await Bun.sleep(300);
  expect(kept('revision-trust-two')).toBe('newer');
  await service.post('/disconnect', { id: 'revision-trust-two' });
}, 20_000);

test('a newer decision not to save a secret discards an older connection Save', async () => {
  await service.save({ id: 'revision-forget', name: 'revision-forget', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  await service.connect('revision-forget', { value: PASSWORD, isSaved: true });
  let current = await service.settled('revision-forget');
  expect(current.connection.status).toBe('trust');
  const beforeRevision = current.secretRevision;
  await service.save({ id: 'revision-forget', name: 'revision-forget', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  expect((await service.server('revision-forget')).secretRevision).toBe(beforeRevision + 1);
  if (current.connection.status === 'trust') await service.post('/trust', { id: 'revision-forget', fingerprint: current.connection.fingerprint });
  current = await service.settled('revision-forget', 'connected');
  expect(current.connection.status).toBe('connected');
  await Bun.sleep(300);
  expect(kept('revision-forget')).toBeNull();
  expect((await service.server('revision-forget')).hasSecret).toBe(false);
  await service.post('/disconnect', { id: 'revision-forget' });
}, 20_000);

test('a save while a typed secret is being kept returns BUSY, and a retry stores the newer secret', async () => {
  const slow = join(service.keyring, 'slow');
  await trustServer(service, targetSshd, 'keep-busy');
  await service.post('/disconnect', { id: 'keep-busy' });
  await service.save({ id: 'keep-busy', name: 'keep-busy', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  writeFileSync(slow, '');
  try {
    await service.connect('keep-busy', { value: PASSWORD, isSaved: true });
    await service.settled('keep-busy', 'connected');
    await Bun.sleep(200);
    const started = Date.now();
    const busy = await service.save({ id: 'keep-busy', name: 'keep-busy', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: 'newer' } });
    expect(busy.status).toBe(400);
    expect(busy.body.error).toMatchObject({ code: 'BUSY', message: 'Another server change is in progress. Try again.' });
    expect(Date.now() - started).toBeLessThan(500);
    rmSync(slow);
    await Bun.sleep(1200);
    const retry = await service.save({ id: 'keep-busy', name: 'keep-busy', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: 'newer' } });
    expect(retry.status).toBe(200);
    expect(kept('keep-busy')).toBe('newer');
  } finally {
    if (existsSync(slow)) rmSync(slow);
    await service.post('/disconnect', { id: 'keep-busy' });
  }
}, 20_000);

test('an invalid jump save changes neither the stored server nor the keyring', async () => {
  await service.save({ id: 'target-invalid-save', name: 'target-invalid-save', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: PASSWORD } });
  const before = await service.server('target-invalid-save');
  const refused = await service.save({ id: 'target-invalid-save', name: 'renamed-invalid', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', jumpId: 'target-invalid-save', secret: { kind: 'set', value: 'other' } });
  expect(refused.status).toBe(400);
  expect(refused.body.error?.fields).toEqual({ jumpId: 'A server cannot use itself as its jump host.' });
  expect(kept('target-invalid-save')).toBe(PASSWORD);
  const after = await service.server('target-invalid-save');
  expect(after.name).toBe('target-invalid-save');
  expect(after.secretRevision).toBe(before.secretRevision);
});

test('readState resolves a saved jump summary from another project without listing it', async () => {
  const projectA = mkdtempSync(join(tmpdir(), 'remote-ssh-a-'));
  const projectB = mkdtempSync(join(tmpdir(), 'remote-ssh-b-'));
  try {
    await service.save({ id: 'hidden-jump', name: 'hidden-jump', port: jumpSshd.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
    expect((await connectTrusted(service, 'hidden-jump')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'hidden-jump' });
    await service.save({ id: 'hidden-jump', name: 'hidden-jump', port: jumpSshd.port, user: 'deploy', keyPath: jumpSshd.keyPath, directory: projectB, secret: { kind: 'forget' } });
    const saved = await service.save({ id: 'visible-target', name: 'visible-target', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'hidden-jump', directory: projectA, secret: { kind: 'forget' } });
    expect(saved.status).toBe(200);
    const state = (await service.post<{ servers: Server[] }>('/state', { directory: projectA })).body;
    expect(state.servers.map(({ id }) => id)).toContain('visible-target');
    expect(state.servers.map(({ id }) => id)).not.toContain('hidden-jump');
    expect(state.servers.find(({ id }) => id === 'visible-target')?.jump).toMatchObject({ id: 'hidden-jump', name: 'hidden-jump', host: '127.0.0.1', port: jumpSshd.port, user: 'deploy', jumpId: null });
  } finally {
    rmSync(projectA, { recursive: true, force: true });
    rmSync(projectB, { recursive: true, force: true });
  }
});

test('a stale or duplicate secret answer is refused without signing in', async () => {
  await trustServer(service, targetSshd, 'stale-prompt');
  await service.post('/disconnect', { id: 'stale-prompt' });
  await service.save({ id: 'stale-prompt', name: 'stale-prompt', port: targetSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  await service.connect('stale-prompt');
  let current = await service.settled('stale-prompt');
  expect(current.connection.status).toBe('secret');
  if (current.connection.status !== 'secret') throw new Error('expected password prompt');
  const first = current.connection.challenge;
  await service.post('/connect', { id: 'stale-prompt', secret: { value: 'wrong', isSaved: false }, challenge: first });
  current = await service.settled('stale-prompt');
  expect(current.connection.status).toBe('secret');
  if (current.connection.status !== 'secret') throw new Error('expected retry prompt');
  const second = current.connection.challenge;
  expect(second).not.toBe(first);
  const stale = await service.post('/connect', { id: 'stale-prompt', secret: { value: PASSWORD, isSaved: false }, challenge: first });
  expect(stale.status).toBe(400);
  expect(stale.body.error).toMatchObject({ code: 'STALE', message: 'This sign-in question has changed. Try again.' });
  current = await service.server('stale-prompt');
  expect(current.connection).toMatchObject({ status: 'secret', isWrong: true, challenge: second });
  const missing = await service.post('/connect', { id: 'stale-prompt', secret: { value: PASSWORD, isSaved: false }, challenge: null });
  expect(missing.status).toBe(400);
  expect(missing.body.error?.code).toBe('STALE');
  await service.post('/connect', { id: 'stale-prompt', secret: { value: PASSWORD, isSaved: false }, challenge: second });
  current = await service.settled('stale-prompt', 'connected');
  expect(current.connection.status).toBe('connected');
  const duplicate = await service.post('/connect', { id: 'stale-prompt', secret: { value: PASSWORD, isSaved: false }, challenge: second });
  expect(duplicate.status).toBe(400);
  expect(duplicate.body.error?.code).toBe('STALE');
  expect((await service.server('stale-prompt')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'stale-prompt' });
});

test('editing a jump host while its prompt is open discards the old answer', async () => {
  await trustPasswordServer('jump-edit-prompt', jumpSshd);

  await trustServer(service, targetSshd, 'target-edit-prompt');
  await service.post('/disconnect', { id: 'target-edit-prompt' });
  await service.save({ id: 'target-edit-prompt', name: 'target-edit-prompt', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-edit-prompt', secret: { kind: 'keep' } });
  await service.connect('target-edit-prompt');
  let target = await service.settled('target-edit-prompt');
  expect(target.connection).toMatchObject({ status: 'secret', isWrong: false, jump: { id: 'jump-edit-prompt' } });
  if (target.connection.status !== 'secret') throw new Error(JSON.stringify(target.connection));
  const challenge = target.connection.challenge;
  const acceptedBefore = passwordAcceptedBy(jumpSshd, 'admin');
  await service.save({ id: 'jump-edit-prompt', name: 'jump-edit-prompt', port: jumpSshd.port, user: 'deploy', auth: 'key', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
  const answer = await service.post('/connect', { id: 'target-edit-prompt', secret: { value: PASSWORD, isSaved: false }, challenge });
  expect(answer.status).toBe(200);
  target = await service.settled('target-edit-prompt', 'connected');
  expect(target.connection.status).toBe('connected');
  expect(passwordAcceptedBy(jumpSshd, 'admin')).toBe(acceptedBefore);
  expect(kept('jump-edit-prompt')).toBeNull();
  await service.post('/disconnect', { id: 'target-edit-prompt' });
});

test('editing a jump host while a target trust question is open discards the retained jump secret', async () => {
  await trustPasswordServer('jump-edit-trust', jumpSshd);

  await service.save({ id: 'target-edit-trust', name: 'target-edit-trust', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-edit-trust', secret: { kind: 'forget' } });
  await service.connect('target-edit-trust');
  let target = await service.settled('target-edit-trust');
  expect(target.connection).toMatchObject({ status: 'secret', isWrong: false, jump: { id: 'jump-edit-trust' } });
  if (target.connection.status !== 'secret') throw new Error(JSON.stringify(target.connection));
  await service.post('/connect', { id: 'target-edit-trust', secret: { value: PASSWORD, isSaved: false }, challenge: target.connection.challenge });
  target = await service.settled('target-edit-trust');
  expect(target.connection.status).toBe('trust');
  const acceptedBefore = passwordAcceptedBy(jumpSshd, 'admin');
  await service.save({ id: 'jump-edit-trust', name: 'jump-edit-trust', port: jumpSshd.port, user: 'deploy', auth: 'key', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
  if (target.connection.status === 'trust') await service.post('/trust', { id: 'target-edit-trust', fingerprint: target.connection.fingerprint });
  target = await service.settled('target-edit-trust', 'connected');
  expect(target.connection.status).toBe('connected');
  expect(passwordAcceptedBy(jumpSshd, 'admin')).toBe(acceptedBefore);
  expect(kept('jump-edit-trust')).toBeNull();
  await service.post('/disconnect', { id: 'target-edit-trust' });
});

test('jump failures name the jump host', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'remote-ssh-bad-key-'));
  const wrongKey = join(folder, 'bad');
  const generated = spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', wrongKey], { encoding: 'utf8' });
  if (generated.status !== 0) throw new Error(generated.stderr);
  try {
    await trustServer(service, jumpSshd, 'jump-fail-key');
    await service.post('/disconnect', { id: 'jump-fail-key' });
    await service.save({ id: 'jump-fail-key', name: 'jump-fail-key', port: jumpSshd.port, user: 'deploy', keyPath: wrongKey, secret: { kind: 'forget' } });
    await service.save({ id: 'target-fail-key', name: 'target-fail-key', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-fail-key', secret: { kind: 'forget' } });
    const keyFailed = await connectTrusted(service, 'target-fail-key');
    expect(keyFailed.connection).toMatchObject({ status: 'failed', title: 'Could not sign in to the jump host' });
    if (keyFailed.connection.status === 'failed') expect(keyFailed.connection.message).toContain('jump-fail-key');

    await trustServer(service, jumpSshd, 'jump-fail-agent');
    await service.post('/disconnect', { id: 'jump-fail-agent' });
    await service.save({ id: 'jump-fail-agent', name: 'jump-fail-agent', port: jumpSshd.port, user: 'deploy', auth: 'agent', keyPath: '', secret: { kind: 'forget' } });
    await service.save({ id: 'target-fail-agent', name: 'target-fail-agent', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-fail-agent', secret: { kind: 'forget' } });
    const agentFailed = await connectTrusted(service, 'target-fail-agent');
    expect(agentFailed.connection).toMatchObject({ status: 'failed', title: 'Could not use the SSH agent for the jump host' });
    if (agentFailed.connection.status === 'failed') expect(agentFailed.connection.message).toContain('jump-fail-agent');

    const gone = await startSshd();
    const port = gone.port;
    const savedKey = join(folder, 'gone-key');
    try {
      await trustServer(service, gone, 'jump-fail-gone');
      await service.post('/disconnect', { id: 'jump-fail-gone' });
      copyFileSync(gone.keyPath, savedKey);
    } finally {
      gone.stop();
    }
    await service.save({ id: 'jump-fail-gone', name: 'jump-fail-gone', port, user: 'deploy', keyPath: savedKey, secret: { kind: 'forget' } });
    await service.save({ id: 'target-fail-gone', name: 'target-fail-gone', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-fail-gone', secret: { kind: 'forget' } });
    const goneFailed = await connectTrusted(service, 'target-fail-gone');
    expect(goneFailed.connection).toMatchObject({ status: 'failed', title: 'Could not reach the jump host' });
    if (goneFailed.connection.status === 'failed') {
      expect(goneFailed.connection.message).toContain('jump-fail-gone');
      expect(goneFailed.connection.message).toContain(String(port));
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('waiting at a jump password prompt is not counted in the network limit', async () => {
  await trustPasswordServer('jump-delayed', jumpSshd);

  await trustServer(service, targetSshd, 'target-delayed');
  await service.post('/disconnect', { id: 'target-delayed' });
  await service.save({ id: 'target-delayed', name: 'target-delayed', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-delayed', secret: { kind: 'keep' } });
  await service.connect('target-delayed');
  let target = await service.settled('target-delayed');
  expect(target.connection).toMatchObject({ status: 'secret', isWrong: false, jump: { id: 'jump-delayed' } });
  if (target.connection.status !== 'secret') throw new Error(JSON.stringify(target.connection));
  await Bun.sleep(20_500);
  target = await service.server('target-delayed');
  expect(target.connection).toMatchObject({ status: 'secret', isWrong: false, jump: { id: 'jump-delayed' } });
  if (target.connection.status !== 'secret') throw new Error(JSON.stringify(target.connection));
  await service.post('/connect', { id: 'target-delayed', secret: { value: PASSWORD, isSaved: false }, challenge: target.connection.challenge });
  expect((await service.settled('target-delayed', 'connected')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'target-delayed' });
}, 35_000);

test('a stored jump secret that cannot be read asks after 3 seconds, and a typed answer avoids waiting', async () => {
  await service.save({ id: 'jump-hang', name: 'jump-hang', port: jumpSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: PASSWORD } });
  expect((await connectTrusted(service, 'jump-hang')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-hang' });
  await trustServer(service, targetSshd, 'target-hang');
  await service.post('/disconnect', { id: 'target-hang' });
  await service.save({ id: 'target-hang', name: 'target-hang', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-hang', secret: { kind: 'keep' } });
  const hang = join(service.keyring, 'hang');
  writeFileSync(hang, '');
  try {
    const started = Date.now();
    await service.connect('target-hang');
    let target = await service.settled('target-hang', undefined, 10_000);
    const waited = Date.now() - started;
    expect(waited).toBeGreaterThanOrEqual(2500);
    expect(waited).toBeLessThan(6000);
    expect(target.connection).toMatchObject({ status: 'secret', isWrong: false, jump: { id: 'jump-hang' } });
    if (target.connection.status !== 'secret') throw new Error(JSON.stringify(target.connection));
    const answerStart = Date.now();
    await service.post('/connect', { id: 'target-hang', secret: { value: PASSWORD, isSaved: false }, challenge: target.connection.challenge });
    target = await service.settled('target-hang', 'connected', 5000);
    expect(target.connection.status).toBe('connected');
    expect(Date.now() - answerStart).toBeLessThan(2000);
    expect(kept('jump-hang')).toBe(PASSWORD);
    await service.post('/disconnect', { id: 'target-hang' });
  } finally {
    rmSync(hang, { force: true });
  }
}, 15_000);

test('cancel during a held jump keyring lookup releases the lock promptly', async () => {
  await service.save({ id: 'jump-hang-cancel', name: 'jump-hang-cancel', port: jumpSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: PASSWORD } });
  expect((await connectTrusted(service, 'jump-hang-cancel')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-hang-cancel' });
  await trustServer(service, targetSshd, 'target-hang-cancel');
  await service.post('/disconnect', { id: 'target-hang-cancel' });
  await service.save({ id: 'target-hang-cancel', name: 'target-hang-cancel', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-hang-cancel', secret: { kind: 'keep' } });
  const hang = join(service.keyring, 'hang');
  writeFileSync(hang, '');
  try {
    await service.connect('target-hang-cancel');
    await Bun.sleep(300);
    expect((await service.server('target-hang-cancel')).connection.status).toBe('connecting');
    const cancelStart = Date.now();
    await service.post('/disconnect', { id: 'target-hang-cancel' });
    expect((await service.settled('target-hang-cancel', undefined, 2000)).connection.status).toBe('idle');
    expect(Date.now() - cancelStart).toBeLessThan(1500);
    const saveStart = Date.now();
    const saved = await service.save({ id: 'target-hang-cancel', name: 'renamed-hang', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-hang-cancel', secret: { kind: 'keep' } });
    expect(saved.status).toBe(200);
    expect(Date.now() - saveStart).toBeLessThan(1500);
    await Bun.sleep(300);
    expect((await service.server('target-hang-cancel')).connection.status).toBe('idle');
    expect(kept('jump-hang-cancel')).toBe(PASSWORD);
  } finally {
    rmSync(hang, { force: true });
  }
});

test('jump close before the target is ready fails naming the jump host', async () => {
  const proxy = await startProxy(jumpSshd.port);
  const silent = await startSilentTarget();
  try {
    await service.save({ id: 'jump-close', name: 'jump-close', host: '127.0.0.1', port: proxy.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
    expect((await connectTrusted(service, 'jump-close')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'jump-close' });
    await service.save({ id: 'target-close', name: 'target-close', host: '127.0.0.1', port: silent.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-close', secret: { kind: 'forget' } });
    await service.connect('target-close');
    for (let start = Date.now(); silent.state.connections === 0; await Bun.sleep(20)) {
      if (Date.now() - start > 5000) throw new Error('the target was not contacted through the jump host');
    }
    proxy.cut();
    const target = await service.settled('target-close', 'failed');
    expect(target.connection).toMatchObject({ status: 'failed', title: 'Could not connect through the jump host' });
    if (target.connection.status === 'failed') expect(target.connection.message).toContain('jump-close');
  } finally {
    proxy.stop();
    silent.stop();
  }
});

test('a jump closing after target SSH ready but before the shell opens fails with the terminal message', async () => {
  const proxy = await startProxy(jumpSshd.port);
  const holder = await startHoldingShellServer();
  try {
    await service.save({ id: 'jump-shell-close', name: 'jump-shell-close', host: '127.0.0.1', port: proxy.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
    expect((await connectTrusted(service, 'jump-shell-close')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'jump-shell-close' });
    const probed = await service.post<ProbeAnswer>('/probe/start', probeRequest('shell-probe', { port: holder.port }));
    expect(probed.body.status).toBe('trust');
    if (probed.body.status !== 'trust') throw new Error(JSON.stringify(probed.body));
    const connected = await service.post<ProbeAnswer>('/probe/start', probeRequest('shell-probe', { port: holder.port, acceptFingerprint: probed.body.fingerprint }));
    expect(connected.body).toEqual({ status: 'connected' });
    const saved = await service.save({ id: 'target-shell-close', name: 'target-shell-close', host: '127.0.0.1', port: holder.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-shell-close', probe: 'shell-probe', secret: { kind: 'forget' } });
    expect(saved.status).toBe(200);
    await service.post('/probe/close', { probe: 'shell-probe' });
    await service.connect('target-shell-close');
    for (let start = Date.now(); holder.state.shells === 0; await Bun.sleep(20)) {
      if (Date.now() - start > 5000) throw new Error('the shell was not requested');
    }
    proxy.cut();
    const target = await service.settled('target-shell-close', 'failed');
    expect(target.connection).toMatchObject({ status: 'failed', title: 'Could not open a terminal' });
    if (target.connection.status === 'failed') {
      expect(target.connection.message).toContain('jump-shell-close');
      expect(target.connection.message).toContain('closed the connection before the terminal opened');
    }
  } finally {
    proxy.stop();
    holder.stop();
  }
});

test('a target that holds the shell request fails after 20 seconds and closes both connections', async () => {
  const holder = await startHoldingShellServer();
  try {
    await trustServer(service, jumpSshd, 'jump-shell-timeout');
    await service.post('/disconnect', { id: 'jump-shell-timeout' });
    const probed = await service.post<ProbeAnswer>('/probe/start', probeRequest('shell-timeout-probe', { port: holder.port }));
    expect(probed.body.status).toBe('trust');
    if (probed.body.status !== 'trust') throw new Error(JSON.stringify(probed.body));
    const connected = await service.post<ProbeAnswer>('/probe/start', probeRequest('shell-timeout-probe', { port: holder.port, acceptFingerprint: probed.body.fingerprint }));
    expect(connected.body).toEqual({ status: 'connected' });
    const saved = await service.save({ id: 'target-shell-timeout', name: 'target-shell-timeout', host: '127.0.0.1', port: holder.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-shell-timeout', probe: 'shell-timeout-probe', secret: { kind: 'forget' } });
    expect(saved.status).toBe(200);
    await service.post('/probe/close', { probe: 'shell-timeout-probe' });
    const started = Date.now();
    await service.connect('target-shell-timeout');
    for (let start = Date.now(); holder.state.shells === 0; await Bun.sleep(20)) {
      if (Date.now() - start > 5000) throw new Error('the shell was not requested');
    }
    const target = await service.settled('target-shell-timeout', 'failed', 25_000);
    const elapsed = Date.now() - started;
    expect(target.connection).toEqual({ status: 'failed', title: 'Could not open a terminal', message: '127.0.0.1 did not start a terminal in time.' });
    expect(elapsed).toBeGreaterThanOrEqual(19_000);
    expect(elapsed).toBeLessThan(24_000);
    expect((await service.server('jump-shell-timeout')).connection.status).toBe('idle');
    for (const start = Date.now(); holder.state.clients > 0; await Bun.sleep(20)) {
      if (Date.now() - start > 3000) throw new Error('the target connection stayed open');
    }
  } finally {
    holder.stop();
  }
}, 35_000);

test('a saved wrong jump secret stays saved while a typed one is used only for the attempt', async () => {
  await service.save({ id: 'jump-saved-wrong', name: 'jump-saved-wrong', port: jumpSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'set', value: 'old' } });
  await service.connect('jump-saved-wrong');
  let jumpState = await service.settled('jump-saved-wrong');
  expect(jumpState.connection.status).toBe('trust');
  if (jumpState.connection.status === 'trust') await service.post('/trust', { id: 'jump-saved-wrong', fingerprint: jumpState.connection.fingerprint });
  jumpState = await service.settled('jump-saved-wrong');
  expect(jumpState.connection).toMatchObject({ status: 'secret', isWrong: true });
  await service.post('/disconnect', { id: 'jump-saved-wrong' });
  expect(kept('jump-saved-wrong')).toBe('old');

  await trustServer(service, targetSshd, 'target-saved-wrong');
  await service.post('/disconnect', { id: 'target-saved-wrong' });
  await service.save({ id: 'target-saved-wrong', name: 'target-saved-wrong', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-saved-wrong', secret: { kind: 'keep' } });
  await service.connect('target-saved-wrong');
  let target = await service.settled('target-saved-wrong');
  expect(target.connection).toMatchObject({ status: 'secret', isWrong: true, jump: { id: 'jump-saved-wrong' } });
  expect(kept('jump-saved-wrong')).toBe('old');
  if (target.connection.status !== 'secret') throw new Error(JSON.stringify(target.connection));
  await service.post('/connect', { id: 'target-saved-wrong', secret: { value: PASSWORD, isSaved: true }, challenge: target.connection.challenge });
  expect((await service.settled('target-saved-wrong', 'connected')).connection.status).toBe('connected');
  expect(kept('jump-saved-wrong')).toBe('old');
  expect(kept('target-saved-wrong')).toBeNull();
  await service.post('/disconnect', { id: 'target-saved-wrong' });

  await service.connect('jump-saved-wrong');
  jumpState = await service.settled('jump-saved-wrong');
  if (jumpState.connection.status !== 'secret') throw new Error(JSON.stringify(jumpState.connection));
  await service.post('/connect', { id: 'jump-saved-wrong', secret: { value: PASSWORD, isSaved: true }, challenge: jumpState.connection.challenge });
  expect((await service.settled('jump-saved-wrong', 'connected')).connection.status).toBe('connected');
  expect(kept('jump-saved-wrong')).toBe(PASSWORD);
  await service.post('/disconnect', { id: 'jump-saved-wrong' });
  await service.connect('jump-saved-wrong', { value: PASSWORD, isSaved: false });
  expect((await service.settled('jump-saved-wrong', 'connected')).connection.status).toBe('connected');
  await Bun.sleep(200);
  expect(kept('jump-saved-wrong')).toBeNull();
  await service.post('/disconnect', { id: 'jump-saved-wrong' });
});

test('a jump closing after the target is connected reconnects the target with a new shell', async () => {
  const proxy = await startProxy(jumpSshd.port);
  try {
    await service.save({ id: 'jump-lost', name: 'jump-lost', host: '127.0.0.1', port: proxy.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
    expect((await connectTrusted(service, 'jump-lost')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'jump-lost' });
    await trustServer(service, targetSshd, 'target-lost');
    await service.post('/disconnect', { id: 'target-lost' });
    await service.save({ id: 'target-lost', name: 'target-lost', port: targetSshd.port, user: 'deploy', keyPath: targetSshd.keyPath, jumpId: 'jump-lost', secret: { kind: 'keep' } });
    await service.connect('target-lost');
    const first = await service.settled('target-lost', 'connected');
    const firstShell = first.shell?.id;
    proxy.cut();
    let again = await service.settled('target-lost', 'connected');
    for (const start = Date.now(); again.shell?.id === firstShell; again = await service.settled('target-lost', 'connected')) {
      if (Date.now() - start > 10_000) throw new Error('the target did not reconnect automatically');
      await Bun.sleep(50);
    }
    expect(again.connection.status).toBe('connected');
    expect(again.shell?.id).not.toBe(firstShell);
    await Bun.sleep(100);
    expect((await service.server('target-lost')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'target-lost' });
  } finally {
    proxy.stop();
  }
});

test('probe through a jump asks target trust, lists folders, and probes check jump trust and jump secret identity', async () => {
  await service.save({ id: 'jump-probe', name: 'jump-probe', port: jumpSshd.port, user: 'deploy', keyPath: jumpSshd.keyPath, secret: { kind: 'forget' } });
  expect((await connectTrusted(service, 'jump-probe')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-probe' });
  const probeRequest = (probe: string, fields: Partial<Parameters<Service['post']>[1]> = {}) => ({
    id: 'not-saved',
    probe,
    host: '127.0.0.1',
    port: targetSshd.port,
    user: 'deploy',
    auth: 'key',
    keyPath: targetSshd.keyPath,
    secret: { kind: 'none' },
    acceptFingerprint: null,
    jumpId: 'jump-probe',
    jumpSecret: { kind: 'none' },
    ...fields,
  });
  const first = await service.post<ProbeAnswer>('/probe/start', probeRequest('jump-probe-1'));
  expect(first.body.status).toBe('trust');
  if (first.body.status !== 'trust') throw new Error(JSON.stringify(first.body));
  const connected = await service.post<ProbeAnswer>('/probe/start', probeRequest('jump-probe-1', { acceptFingerprint: first.body.fingerprint }));
  expect(connected.body).toEqual({ status: 'connected' });
  const listing = await service.post<ListAnswer>('/probe/list', { probe: 'jump-probe-1', path: '/srv/files' });
  expect(listing.status).toBe(200);
  expect(listing.body.entries.map(({ name }) => name)).toContain('sub');
  expect(JSON.stringify((await service.post('/state', { directory: null })).body)).not.toContain('target-saved-by-probe');

  const untrustedProbe = await service.post<ProbeAnswer>('/probe/start', probeRequest('jump-probe-untrusted', { jumpId: 'jump-untrusted' }));
  expect(untrustedProbe.body).toEqual({ status: 'failed', title: 'Jump host is not trusted', message: 'Open jump-untrusted and connect once to trust it before using it as a jump host.' });

  await service.save({ id: 'jump-probe-pass', name: 'jump-probe-pass', port: jumpSshd.port, user: 'admin', auth: 'password', keyPath: '', secret: { kind: 'forget' } });
  await service.connect('jump-probe-pass');
  let jumpState = await service.settled('jump-probe-pass');
  if (jumpState.connection.status !== 'secret') throw new Error(JSON.stringify(jumpState.connection));
  await service.post('/connect', { id: 'jump-probe-pass', secret: { value: PASSWORD, isSaved: false }, challenge: jumpState.connection.challenge });
  jumpState = await service.settled('jump-probe-pass');
  if (jumpState.connection.status === 'trust') await service.post('/trust', { id: 'jump-probe-pass', fingerprint: jumpState.connection.fingerprint });
  expect((await service.settled('jump-probe-pass', 'connected')).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'jump-probe-pass' });
  const passRequest = (fields: Partial<ProbeStartRequest> = {}) => probeRequest('jump-probe-2', { jumpId: 'jump-probe-pass', ...fields });
  const asked = await service.post<ProbeAnswer>('/probe/start', passRequest());
  expect(asked.body).toMatchObject({ status: 'jump-secret', kind: 'password', isWrong: false });
  if (asked.body.status !== 'jump-secret') throw new Error(JSON.stringify(asked.body));
  const wrong = await service.post<ProbeAnswer>('/probe/start', passRequest({ jumpSecret: { kind: 'typed', value: 'wrong', identity: asked.body.identity } }));
  expect(wrong.body).toEqual({ status: 'jump-secret', kind: 'password', isWrong: true, identity: asked.body.identity });
  const oldIdentity = await service.post<ProbeAnswer>('/probe/start', passRequest({ jumpSecret: { kind: 'typed', value: PASSWORD, identity: 'not-current' } }));
  expect(oldIdentity.body).toEqual({ status: 'jump-secret', kind: 'password', isWrong: false, identity: asked.body.identity });
  const right = await service.post<ProbeAnswer>('/probe/start', passRequest({ jumpSecret: { kind: 'typed', value: PASSWORD, identity: asked.body.identity } }));
  expect(right.body.status).toBe('trust');
  expect(kept('jump-probe-pass')).toBeNull();
});
