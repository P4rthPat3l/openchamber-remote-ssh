import { afterAll, beforeAll, expect, test } from 'bun:test';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ssh2, { type AuthContext } from 'ssh2';
import type { ChangeAnswer, KeyAnswer, SaveRequest, Server, SuggestionsAnswer } from '../../src/contract.ts';
import { startService, startSshd, stopServices, temporaryFolder, type Service, type Sshd } from './harness.ts';

const PASSWORD = 'correct horse';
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

const admin = (id: string, fields: Partial<SaveRequest> = {}) => ({ id, port: sshd.port, user: 'admin', auth: 'password' as const, ...fields });

/** Connects, and trusts the server when it is asked. */
async function signIn(id: string, secret: Parameters<Service['connect']>[1] = null): Promise<Server> {
  await service.connect(id, secret);
  const { connection } = await service.settled(id);
  if (connection.status === 'trust') await service.post('/trust', { id, fingerprint: connection.fingerprint });
  return service.settled(id);
}

const kept = (id: string) => (readdirSync(service.keyring).includes(id) ? readFileSync(join(service.keyring, id), 'utf8') : null);
const within = async (isDone: () => unknown) => {
  for (const start = Date.now(); !(await isDone()); await Bun.sleep(20)) if (Date.now() - start > 5000) throw new Error('it did not happen');
};

test('a saved password signs in, also after a restart, and is only in the keyring', async () => {
  const { body } = await service.save(admin('saved', { secret: { kind: 'set', value: PASSWORD } }));
  expect(body.warning).toBeNull();
  expect((await signIn('saved')).connection.status).toBe('connected');
  expect(kept('saved')).toBe(PASSWORD);
  expect(JSON.stringify((await service.post('/state', { directory: null })).body)).not.toContain(PASSWORD);
  expect(readFileSync(join(service.dataFolder, 'servers.json'), 'utf8')).not.toContain(PASSWORD);

  const folder = temporaryFolder();
  const first = await startService(folder);
  await first.save(admin('again', { secret: { kind: 'set', value: PASSWORD } }));
  first.stop();
  const second = await startService(folder);
  await second.connect('again');
  const { connection } = await second.settled('again');
  if (connection.status !== 'trust') throw new Error(JSON.stringify(connection));
  await second.post('/trust', { id: 'again', fingerprint: connection.fingerprint });
  expect((await second.settled('again')).connection.status).toBe('connected');
  second.stop();
});

test('a password that is not saved is asked for, and one typed is saved only once the server took it', async () => {
  await service.save(admin('asked'));
  expect((await signIn('asked')).connection).toEqual({ status: 'secret', isWrong: false });
  expect((await signIn('asked', { value: 'wrong', isSaved: true })).connection).toEqual({ status: 'secret', isWrong: true });
  expect(kept('asked')).toBeNull();
  expect((await signIn('asked', { value: PASSWORD, isSaved: true })).connection.status).toBe('connected');
  await within(async () => (await service.server('asked')).hasSecret);
  expect(kept('asked')).toBe(PASSWORD);
  // Typed again with Save unticked, the old one is forgotten.
  await service.post('/disconnect', { id: 'asked' });
  await signIn('asked', { value: PASSWORD, isSaved: false });
  await within(async () => !(await service.server('asked')).hasSecret);
  expect(kept('asked')).toBeNull();
});

test('a wrong saved password is sent once and stays until another one works', async () => {
  await service.save(admin('stale', { secret: { kind: 'set', value: 'old' } }));
  const failures = () => sshd.log().match(/Failed password for admin/g)?.length ?? 0;
  const before = failures();
  expect((await signIn('stale')).connection).toEqual({ status: 'secret', isWrong: true });
  expect(failures()).toBe(before + 1);
  expect(kept('stale')).toBe('old');
});

test('a key with a passphrase asks for it, and says when it is wrong', async () => {
  await service.save({ id: 'locked', port: sshd.port, keyPath: sshd.lockedKeyPath });
  expect((await signIn('locked')).connection).toEqual({ status: 'secret', isWrong: false });
  expect((await signIn('locked', { value: 'no', isSaved: false })).connection).toEqual({ status: 'secret', isWrong: true });
  expect((await signIn('locked', { value: 'open sesame', isSaved: false })).connection.status).toBe('connected');
});

test('a keyring that refuses still saves the server and warns', async () => {
  const lock = join(service.keyring, 'locked');
  writeFileSync(lock, '');
  try {
    const { status, body } = await service.save(admin('unkept', { secret: { kind: 'set', value: PASSWORD } }));
    expect(status).toBe(200);
    expect(body.warning).toContain('not saved');
    expect((await signIn('unkept')).connection).toEqual({ status: 'secret', isWrong: false });
    // Saving after the sign-in fails too, and the session stays.
    expect((await signIn('unkept', { value: PASSWORD, isSaved: true })).connection.status).toBe('connected');
    await within(() => service.warnings.length > 0);
    expect((await service.server('unkept')).connection.status).toBe('connected');
  } finally {
    rmSync(lock);
  }
});

test('a password that could not be replaced is deleted with the server', async () => {
  const lock = join(service.keyring, 'locked');
  await service.save(admin('replaced', { secret: { kind: 'set', value: 'one' } }));
  writeFileSync(lock, '');
  await service.save(admin('replaced', { secret: { kind: 'set', value: 'two' } })).finally(() => rmSync(lock));
  expect(kept('replaced')).toBe('one');
  expect((await service.post<ChangeAnswer>('/server/remove', { id: 'replaced' })).body).toEqual({ warning: null });
  expect(kept('replaced')).toBeNull();
});

test('a password saved slowly does not reach a server that was edited or removed meanwhile', async () => {
  const slow = join(service.keyring, 'slow');
  for (const id of ['edited', 'removed']) {
    await service.save(admin(id));
    await signIn(id, { value: PASSWORD, isSaved: false });
    await service.post('/disconnect', { id });
    writeFileSync(slow, '');
    await service.connect(id, { value: PASSWORD, isSaved: true });
    await service.settled(id, 'connected');
    if (id === 'edited') await service.save(admin(id, { host: 'localhost' }));
    else await service.post('/server/remove', { id });
    await Bun.sleep(2500);
    rmSync(slow);
    expect({ id, kept: kept(id) }).toEqual({ id, kept: null });
  }
  expect((await service.server('edited')).hasSecret).toBe(false);
}, 15_000);

test('cancelling while the keyring is slow connects nothing later', async () => {
  const slow = join(service.keyring, 'slow');
  await service.save(admin('cancelled', { secret: { kind: 'set', value: PASSWORD } }));
  writeFileSync(slow, '');
  await service.connect('cancelled');
  await service.post('/disconnect', { id: 'cancelled' });
  await Bun.sleep(1500);
  rmSync(slow);
  expect((await service.server('cancelled')).connection.status).toBe('idle');
});

test('a server that allows no password says so', async () => {
  const server = await startAsking((context) => context.reject(['publickey']));
  await service.save(admin('keys-only', { port: server.port }));
  const { connection } = await signIn('keys-only', { value: PASSWORD, isSaved: false });
  expect(connection).toMatchObject({ status: 'failed', message: expect.stringContaining('does not allow signing in with a password') });
  server.stop();
});

test('editing the address of an ended session keeps its output', async () => {
  await service.save(admin('ended'));
  const shell = (await signIn('ended', { value: PASSWORD, isSaved: false })).shell?.id ?? '';
  await service.type('ended', shell, 'exit\r');
  await service.settled('ended', 'ended');
  await service.save(admin('ended', { host: 'localhost' }));
  expect(await service.output('ended', shell, /exit/)).toContain('exit');
});

test('a saved password goes to no other server or user', async () => {
  const fields = admin('mine', { secret: { kind: 'set', value: PASSWORD } });
  const secret = { kind: 'keep' } as const;
  await service.save(fields);
  await service.save({ ...fields, name: 'renamed', secret });
  expect((await service.server('mine')).hasSecret).toBe(true);
  await service.save({ ...fields, host: 'localhost', secret });
  expect((await service.server('mine')).hasSecret).toBe(false);
  expect(kept('mine')).toBeNull();
  await service.save(fields);
  await service.save({ ...fields, user: 'deploy', secret });
  expect(kept('mine')).toBeNull();
});

test('editing keeps an open session, and removing ends it and deletes the password', async () => {
  const fields = admin('gone', { secret: { kind: 'set', value: PASSWORD } });
  await service.save(fields);
  await signIn('gone');
  await service.save({ ...fields, name: 'new name', port: 1, secret: { kind: 'keep' } });
  expect(await service.server('gone')).toMatchObject({ name: 'new name', trust: null, connection: { status: 'connected' } });
  await service.save(fields);
  expect((await service.post<ChangeAnswer>('/server/remove', { id: 'gone' })).body).toEqual({ warning: null });
  expect(kept('gone')).toBeNull();
  expect(service.server('gone')).rejects.toThrow('no server gone');
  expect((await service.connect('gone')).body.error?.code).toBe('NOT_FOUND');
});

/** An SSH server that asks what the test wants, and keeps what it was told. */
async function startAsking(decide: (context: AuthContext, told: string[]) => void) {
  const told: string[] = [];
  const server = new ssh2.Server({ hostKeys: [ssh2.utils.generateKeyPairSync('ed25519').private] }, (client) => {
    client.on('authentication', (context) => decide(context, told)).on('error', () => {});
    client.on('session', (accept) => {
      const session = accept();
      session.on('pty', (done) => done?.());
      session.on('shell', (done) => void done().write('welcome'));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the server has no port');
  return { port: address.port, told, stop: () => server.close() };
}

const ask = (context: AuthContext, told: string[], prompts: { prompt: string; echo: boolean }[], then: (answers: string[]) => void) => {
  if (context.method !== 'keyboard-interactive') return context.reject(['keyboard-interactive']);
  context.prompt(prompts, (answers) => {
    told.push(...answers);
    then(answers);
  });
};

test('a server that only asks by question gets the password', async () => {
  const server = await startAsking((context, told) =>
    ask(context, told, [{ prompt: '(admin@host) Password: ', echo: false }], ([answer]) => (answer === PASSWORD ? context.accept() : context.reject(['keyboard-interactive']))),
  );
  await service.save(admin('question', { port: server.port }));
  expect((await signIn('question', { value: 'wrong', isSaved: false })).connection).toEqual({ status: 'secret', isWrong: true });
  expect((await signIn('question', { value: PASSWORD, isSaved: false })).connection.status).toBe('connected');
  await service.post('/disconnect', { id: 'question' });
  server.stop();
});

test('a server that wants a second code is not supported, and never gets the password as one', async () => {
  const code = [{ prompt: 'Verification code: ', echo: false }];
  const cases: [string, Partial<SaveRequest>, (context: AuthContext, told: string[]) => void, string[]][] = [
    ['code first', { auth: 'password' }, (context, told) => ask(context, told, code, () => context.accept()), []],
    ['password, then code', { auth: 'password' }, (context, told) => ask(context, told, [{ prompt: 'Password: ', echo: false }], () => ask(context, told, code, () => context.accept())), [PASSWORD]],
    ['one-time password', { auth: 'password' }, (context, told) => ask(context, told, [{ prompt: 'One-time password (OATH) for `admin`: ', echo: false }], () => context.accept()), []],
    ['two at once', { auth: 'password' }, (context, told) => ask(context, told, [{ prompt: 'Password: ', echo: false }, ...code], () => context.accept()), []],
    ['key, then code', { auth: 'key', keyPath: sshd.keyPath }, (context, told) => {
      if (context.method === 'publickey') return context.reject(['keyboard-interactive'], true);
      if (context.method === 'none') return context.reject(['publickey']);
      ask(context, told, code, () => context.accept());
    }, []],
  ];
  for (const [index, [name, fields, decide, expected]] of cases.entries()) {
    const server = await startAsking(decide);
    const id = `code-${index}`;
    await service.save(admin(id, { port: server.port, ...fields }));
    const { connection } = await signIn(id, fields.auth === 'password' ? { value: PASSWORD, isSaved: false } : null);
    expect({ name, ...connection }).toMatchObject({ name, status: 'failed', title: 'This sign-in is not supported yet' });
    expect({ name, told: server.told }).toEqual({ name, told: expected });
    server.stop();
  }
});

test('hosts and keys are suggested from ~/.ssh', async () => {
  const folder = join(service.home, '.ssh');
  mkdirSync(join(folder, 'more'));
  copyFileSync(sshd.keyPath, join(folder, 'work'));
  copyFileSync(`${sshd.keyPath}.pub`, join(folder, 'work.pub'));
  copyFileSync(sshd.lockedKeyPath, join(folder, 'home key'));
  writeFileSync(join(folder, 'config'), 'Include more/*.conf\nHost shop web-* # the main one\n  HostName shop.example.com\n  User deploy\n  Port 2222\n  IdentityFile ~/.ssh/work\nHost shop-db\n  ProxyJump shop\nHost -oops\nHost *\n  User fallback\n');
  writeFileSync(join(folder, 'more', 'nas.conf'), 'Host "nas" !shop\n  HostName 10.0.0.12\n');
  const { hosts, keys } = (await service.post<SuggestionsAnswer>('/ssh/suggestions', {})).body;
  // `ssh` itself refuses a host that starts with a dash.
  expect(hosts.map(({ name }) => name).toSorted()).toEqual(['nas', 'shop', 'shop-db']);
  expect(hosts.find(({ name }) => name === 'shop')).toEqual({ name: 'shop', host: 'shop.example.com', port: 2222, user: 'deploy', keyPath: '~/.ssh/work', isSupported: true });
  expect(hosts.find(({ name }) => name === 'nas')).toMatchObject({ host: '10.0.0.12', user: 'fallback', keyPath: null });
  expect(hosts.find(({ name }) => name === 'shop-db')).toMatchObject({ isSupported: false });
  expect(keys).toEqual([{ path: '~/.ssh/home key', isEncrypted: true }, { path: '~/.ssh/work', isEncrypted: false }]);
  expect((await service.post<KeyAnswer>('/ssh/key', { path: sshd.lockedKeyPath })).body).toEqual({ key: { path: sshd.lockedKeyPath, isEncrypted: true } });
  expect((await service.post<KeyAnswer>('/ssh/key', { path: '/etc/hostname' })).body).toEqual({ key: null });
});

test('a list saved by version 0.1.0 is still read', async () => {
  const folder = temporaryFolder();
  const old = { id: 'old', name: 'old', host: '127.0.0.1', port: sshd.port, user: 'deploy', keyPath: sshd.keyPath, folder: '', project: null, trust: null };
  writeFileSync(join(folder, 'servers.json'), JSON.stringify({ version: 1, servers: [old] }));
  const later = await startService(folder);
  expect(await later.server('old')).toMatchObject({ auth: 'key', hasSecret: false });
  later.stop();
});
