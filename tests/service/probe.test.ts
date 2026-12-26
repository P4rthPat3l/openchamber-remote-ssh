import { afterAll, beforeAll, expect, test } from 'bun:test';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ListAnswer, ProbeAnswer, ProbeStartRequest, State } from '../../src/contract.ts';
import { startService, startSshd, stopServices, type Service, type Sshd } from './harness.ts';

const PASSWORD = 'correct horse';
const KEY_PASSPHRASE = 'open sesame';
let sshd: Sshd;
let service: Service;

beforeAll(async () => {
  sshd = await startSshd();
  service = await startService();
}, 120_000);

afterAll(() => {
  stopServices();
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
  const notKey = await started({ probe: 'key-bad', keyPath: `${sshd.keyPath}.pub` });
  expect(notKey.status).toBe(400);
  expect(notKey.body.error?.fields).toEqual({ keyPath: 'No private key here. Check the path or choose a key.' });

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
