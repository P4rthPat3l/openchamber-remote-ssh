import { afterAll, beforeAll, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { KeyAnswer, ProbeAnswer, SaveRequest, Server, SuggestionsAnswer, TypedSecret } from '../../src/contract.ts';
import { startFake, startService, startSshd, stopServices, temporaryFolder, type Service, type Sshd } from './harness.ts';

const PASSPHRASE = 'test pass';
const NO_MATCH = 'No private key matches this public key. Put the private key beside the public key, or choose the private key instead.';
const NOT_A_KEY = 'No private key here. Check the path or choose a key.';
const fixture = (name: string) => join(import.meta.dirname, '../fixtures/keys', name);

let sshd: Sshd;
let service: Service;

beforeAll(async () => {
  sshd = await startSshd({
    extraPublicKeys: ['ed25519-v3', 'ed25519-enc', 'ed25519-v2', 'ed25519-v2-enc', 'ed25519-ai-enc', 'ecdsa-v3', 'ecdsa-enc', 'rsa-v3'].map((name) => fixture(`${name}.pub`)),
  });
  service = await startService();
}, 120_000);

afterAll(() => {
  stopServices();
  sshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
});

const keyAnswer = async (path: string) => (await service.post<KeyAnswer>('/ssh/key', { path })).body.key;

async function trustAndConnect(id: string, secret: TypedSecret | null = null): Promise<Server> {
  await service.connect(id, secret);
  let found = await service.settled(id);
  if (found.connection.status === 'trust') {
    expect((await service.post('/trust', { id, fingerprint: found.connection.fingerprint })).status).toBe(200);
    found = await service.settled(id);
  }
  return found;
}

async function openKey(id: string, keyPath: string, passphrase?: string, extra: Partial<SaveRequest> = {}): Promise<Server> {
  const saved = await service.save({
    id,
    port: sshd.port,
    keyPath,
    ...(passphrase === undefined ? {} : { secret: { kind: 'set' as const, value: passphrase } }),
    ...extra,
  });
  expect(saved.status).toBe(200);
  const found = await trustAndConnect(id);
  expect(found.connection.status).toBe('connected');
  return found;
}

async function shellEcho(id: string, text: string) {
  const { shell } = await service.server(id);
  if (!shell) throw new Error(`no shell on ${id}`);
  await service.type(id, shell.id, `echo ${text}\r`);
  expect(await service.output(id, shell.id, new RegExp(text))).toContain(text);
}

const probeStart = (fields: Record<string, unknown>) =>
  service.post<ProbeAnswer>('/probe/start', {
    id: 'no-saved',
    probe: 'keys-probe',
    host: '127.0.0.1',
    port: sshd.port,
    user: 'deploy',
    auth: 'key',
    keyPath: '',
    secret: { kind: 'none' },
    acceptFingerprint: null,
    jumpId: null,
    jumpSecret: { kind: 'none' },
    ...fields,
  });

test('PPK v3 and v2 keys for Ed25519, ECDSA and RSA connect and run a terminal command', async () => {
  for (const name of ['ed25519-v3', 'ed25519-v2', 'ecdsa-v3', 'rsa-v3']) {
    const path = fixture(`${name}.ppk`);
    expect(await keyAnswer(path)).toEqual({ path, isEncrypted: false });
    const found = await openKey(`ppk-${name}`, path);
    expect(found.connection.status).toBe('connected');
    await shellEcho(`ppk-${name}`, `ppk-ok-${name}`);
  }
}, 60_000);

test('a DSA PPK key signs in', async () => {
  const fake = await startFake(null);
  try {
    const path = fixture('dsa-v3.ppk');
    expect(await keyAnswer(path)).toEqual({ path, isEncrypted: false });
    const saved = await service.save({ id: 'ppk-dsa', port: fake.port, keyPath: path });
    expect(saved.status).toBe(200);
    expect((await trustAndConnect('ppk-dsa')).connection.status).toBe('connected');
  } finally {
    fake.stop();
  }
}, 30_000);

test('an encrypted PPK asks for its passphrase, refuses a wrong one and accepts the right one', async () => {
  const path = fixture('ed25519-enc.ppk');
  expect(await keyAnswer(path)).toEqual({ path, isEncrypted: true });
  expect((await service.save({ id: 'ppk-enc', port: sshd.port, keyPath: path, secret: { kind: 'forget' } })).status).toBe(200);
  await service.connect('ppk-enc');
  expect((await service.settled('ppk-enc')).connection).toMatchObject({ status: 'secret', isWrong: false });
  await service.connect('ppk-enc', { value: 'not the passphrase', isSaved: false });
  expect((await service.settled('ppk-enc')).connection).toMatchObject({ status: 'secret', isWrong: true });
  const found = await trustAndConnect('ppk-enc', { value: PASSPHRASE, isSaved: false });
  expect(found.connection.status).toBe('connected');
  await shellEcho('ppk-enc', 'ppk-pass-ok');
  expect((await service.server('ppk-enc')).hasSecret).toBe(false);
}, 30_000);

test('encrypted PPK v2, Argon2i and ECDSA keys connect with their saved passphrase', async () => {
  for (const name of ['ed25519-v2-enc', 'ed25519-ai-enc', 'ecdsa-enc']) {
    const id = `ppk-saved-${name}`;
    const found = await openKey(id, fixture(`${name}.ppk`), PASSPHRASE);
    expect(found.hasSecret).toBe(true);
  }
  await shellEcho('ppk-saved-ecdsa-enc', 'saved-pass-ok');
}, 30_000);

test('an RFC 4716 public key beside its PPK resolves to the PPK, saves that path and uses the saved passphrase', async () => {
  const folder = temporaryFolder();
  try {
    const keyPath = join(folder, 'dev.ppk');
    const pubPath = join(folder, 'dev.pub');
    copyFileSync(fixture('ecdsa-enc.ppk'), keyPath);
    copyFileSync(fixture('ecdsa-enc.rfc4716.pub'), pubPath);
    // A different name with the same key must not win over the matching base name.
    copyFileSync(fixture('ecdsa-enc.ppk'), join(folder, 'aaa.ppk'));
    expect(await keyAnswer(pubPath)).toEqual({ path: keyPath, isEncrypted: true });
    const found = await openKey('pub-rfc', pubPath, PASSPHRASE);
    expect(found.keyPath).toBe(keyPath);
    expect(found.hasSecret).toBe(true);
    await shellEcho('pub-rfc', 'rfc-pub-ok');

    const probe = await probeStart({ id: 'pub-rfc', keyPath: pubPath, secret: { kind: 'saved' } });
    expect(probe.status).toBe(200);
    expect(probe.body).toEqual({ status: 'connected' });
    expect((await service.post('/probe/close', { probe: 'keys-probe' })).status).toBe(200);

    // Matching is by public key bytes, not by file name.
    const renamed = join(folder, 'other-private');
    copyFileSync(fixture('ecdsa-enc.ppk'), renamed);
    const given = join(folder, 'given.pub');
    copyFileSync(fixture('ecdsa-enc.rfc4716.pub'), given);
    expect(await keyAnswer(given)).toEqual({ path: renamed, isEncrypted: true });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 30_000);

test('an OpenSSH public key resolves to its sibling private key and a mismatch is skipped', async () => {
  expect(await keyAnswer(`${sshd.keyPath}.pub`)).toEqual({ path: sshd.keyPath, isEncrypted: false });

  const folder = temporaryFolder();
  try {
    const pubPath = join(folder, 'mismatch.pub');
    copyFileSync(`${sshd.keyPath}.pub`, pubPath);
    copyFileSync(fixture('ed25519-v3.ppk'), join(folder, 'mismatch.ppk'));
    expect(await keyAnswer(pubPath)).toBeNull();
    const saved = await service.save({ id: 'bad-pub', port: sshd.port, keyPath: pubPath });
    expect(saved.status).toBe(400);
    expect(saved.body.error?.fields).toEqual({ keyPath: NO_MATCH });
    expect(service.server('bad-pub')).rejects.toThrow('no server bad-pub');
    const probe = await probeStart({ keyPath: pubPath });
    expect(probe.status).toBe(400);
    expect(probe.body.error?.fields).toEqual({ keyPath: NO_MATCH });

    const missing = await service.save({ id: 'missing-key', port: sshd.port, keyPath: join(folder, 'not-there.pub') });
    expect(missing.body.error?.fields).toEqual({ keyPath: NOT_A_KEY });
    const invalidPath = join(folder, 'not-a-key');
    writeFileSync(invalidPath, 'hello');
    const invalid = await service.save({ id: 'invalid-key', port: sshd.port, keyPath: invalidPath });
    expect(invalid.body.error?.fields).toEqual({ keyPath: NOT_A_KEY });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 30_000);

test('a public key with no private key beside it resolves to a matching key in ~/.ssh', async () => {
  const homeKey = join(service.home, '.ssh', 'home-key');
  const folder = temporaryFolder();
  try {
    copyFileSync(fixture('ed25519-v3.ppk'), homeKey);
    const pubPath = join(folder, 'given.pub');
    copyFileSync(fixture('ed25519-v3.pub'), pubPath);
    expect(await keyAnswer(pubPath)).toEqual({ path: '~/.ssh/home-key', isEncrypted: false });
  } finally {
    rmSync(homeKey, { force: true });
    rmSync(folder, { recursive: true, force: true });
  }
}, 30_000);

test('a same-named encrypted legacy PEM key is used when its public half cannot be read', async () => {
  const folder = temporaryFolder();
  try {
    const legacy = join(folder, 'legacy');
    const generated = spawnSync('ssh-keygen', ['-q', '-t', 'rsa', '-b', '2048', '-m', 'PEM', '-N', 'open sesame', '-f', legacy], { encoding: 'utf8' });
    if (generated.status !== 0) throw new Error(`ssh-keygen failed: ${generated.stderr}`);
    expect(await keyAnswer(`${legacy}.pub`)).toEqual({ path: legacy, isEncrypted: true });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 30_000);

test('key suggestions list a PPK in ~/.ssh and do not list its public key', async () => {
  const extra = join(service.home, '.ssh', 'extra.ppk');
  copyFileSync(fixture('ed25519-v3.ppk'), extra);
  copyFileSync(fixture('ed25519-v3.pub'), `${extra}.pub`);
  try {
    const { status, body } = await service.post<SuggestionsAnswer>('/ssh/suggestions', {});
    expect(status).toBe(200);
    expect(body.keys).toContainEqual({ path: '~/.ssh/extra.ppk', isEncrypted: false });
    expect(body.keys.some(({ path }) => path.endsWith('.pub'))).toBe(false);
  } finally {
    rmSync(extra, { force: true });
    rmSync(`${extra}.pub`, { force: true });
  }
}, 30_000);

test('a jump host saved with a public key path stores the private key and connects through it', async () => {
  const folder = temporaryFolder();
  try {
    const pubPath = join(folder, 'jump.pub');
    const keyPath = join(folder, 'jump.ppk');
    copyFileSync(fixture('ed25519-v3.pub'), pubPath);
    copyFileSync(fixture('ed25519-v3.ppk'), keyPath);
    expect((await service.save({ id: 'jump-pub', port: sshd.port, keyPath: pubPath })).status).toBe(200);
    expect((await service.server('jump-pub')).keyPath).toBe(keyPath);
    expect((await trustAndConnect('jump-pub')).connection.status).toBe('connected');

    expect((await service.save({ id: 'through-pub-jump', port: sshd.port, keyPath: sshd.keyPath, jumpId: 'jump-pub', secret: { kind: 'forget' } })).status).toBe(200);
    expect((await trustAndConnect('through-pub-jump')).connection.status).toBe('connected');
    await shellEcho('through-pub-jump', 'jump-pub-ok');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 40_000);

test('unsupported PPK versions, algorithms and a tampered unencrypted PPK are refused', async () => {
  const folder = temporaryFolder();
  try {
    const source = readFileSync(fixture('ed25519-v3.ppk'), 'utf8');
    const v4 = join(folder, 'v4.ppk');
    writeFileSync(v4, source.replace('PuTTY-User-Key-File-3:', 'PuTTY-User-Key-File-4:'));
    const badVersion = await service.save({ id: 'ppk-v4', port: sshd.port, keyPath: v4 });
    expect(badVersion.status).toBe(400);
    expect(badVersion.body.error?.fields).toEqual({ keyPath: NOT_A_KEY });

    const ed448 = join(folder, 'ed448.ppk');
    writeFileSync(ed448, source.replace('PuTTY-User-Key-File-3: ssh-ed25519', 'PuTTY-User-Key-File-3: ssh-ed448'));
    const badAlgorithm = await service.save({ id: 'ppk-ed448', port: sshd.port, keyPath: ed448 });
    expect(badAlgorithm.status).toBe(400);
    expect(badAlgorithm.body.error?.fields).toEqual({ keyPath: NOT_A_KEY });

    const macLine = source.split('\n').find((line) => line.startsWith('Private-MAC: '));
    if (!macLine) throw new Error('fixture has no Private-MAC');
    const tampered = join(folder, 'tampered.ppk');
    writeFileSync(tampered, source.replace(macLine, `${macLine.slice(0, -1)}${macLine.endsWith('0') ? '1' : '0'}`));
    const badMac = await service.save({ id: 'ppk-tampered', port: sshd.port, keyPath: tampered });
    expect(badMac.status).toBe(400);
    expect(badMac.body.error?.fields).toEqual({ keyPath: NOT_A_KEY });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 30_000);
