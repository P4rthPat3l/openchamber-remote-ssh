import { afterAll, beforeAll, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ssh2, { type AuthContext } from 'ssh2';
import type { ChangeAnswer, KeyAnswer, SaveRequest, Server, State, SuggestionsAnswer } from '../../src/contract.ts';
import { startAgent, startFakeAgent, startSecondStepServer, startService, startSshd, stopServices, temporaryFolder, type Service, type Sshd } from './harness.ts';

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
const keptIn = (target: Service, id: string) => (readdirSync(target.keyring).includes(id) ? readFileSync(join(target.keyring, id), 'utf8') : null);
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
  expect((await signIn('asked')).connection).toMatchObject({ status: 'secret', isWrong: false, challenge: expect.any(String) });
  expect((await signIn('asked', { value: 'wrong', isSaved: true })).connection).toMatchObject({ status: 'secret', isWrong: true, challenge: expect.any(String) });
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
  expect((await signIn('stale')).connection).toMatchObject({ status: 'secret', isWrong: true, challenge: expect.any(String) });
  expect(failures()).toBe(before + 1);
  expect(kept('stale')).toBe('old');
});

test('a key with a passphrase asks for it, and says when it is wrong', async () => {
  await service.save({ id: 'locked', port: sshd.port, keyPath: sshd.lockedKeyPath });
  expect((await signIn('locked')).connection).toMatchObject({ status: 'secret', isWrong: false, challenge: expect.any(String) });
  expect((await signIn('locked', { value: 'no', isSaved: false })).connection).toMatchObject({ status: 'secret', isWrong: true, challenge: expect.any(String) });
  expect((await signIn('locked', { value: 'open sesame', isSaved: false })).connection.status).toBe('connected');
});

test('a keyring that refuses still saves the server and warns', async () => {
  const lock = join(service.keyring, 'locked');
  writeFileSync(lock, '');
  try {
    const { status, body } = await service.save(admin('unkept', { secret: { kind: 'set', value: PASSWORD } }));
    expect(status).toBe(200);
    expect(body.warning).toContain('not saved');
    expect((await signIn('unkept')).connection).toMatchObject({ status: 'secret', isWrong: false, challenge: expect.any(String) });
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

test('a slow password save makes a concurrent server edit busy, and a retry still clears the password', async () => {
  const slow = join(service.keyring, 'slow');
  for (const id of ['edited', 'removed']) {
    await service.save(admin(id));
    await signIn(id, { value: PASSWORD, isSaved: false });
    await service.post('/disconnect', { id });
    writeFileSync(slow, '');
    await service.connect(id, { value: PASSWORD, isSaved: true });
    await service.settled(id, 'connected');
    const apply = () => (id === 'edited' ? service.save(admin(id, { host: 'localhost' })) : service.post('/server/remove', { id }));
    let answer = await apply();
    if (answer.body.error?.code === 'BUSY') {
      rmSync(slow);
      await Bun.sleep(1200);
      answer = await apply();
    } else {
      rmSync(slow);
    }
    expect(answer.status).toBe(200);
    await Bun.sleep(100);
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
      session.on('exec', (done) => void done().write('welcome'));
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
  expect((await signIn('question', { value: 'wrong', isSaved: false })).connection).toMatchObject({ status: 'secret', isWrong: true, challenge: expect.any(String) });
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
  expect(await later.server('old')).toMatchObject({ auth: 'key', hasSecret: false, jumpId: null, secretRevision: 0 });
  later.stop();
});

const agentFields = (id: string, port: number, extra: Partial<SaveRequest> = {}): Partial<SaveRequest> & Pick<SaveRequest, 'id'> => ({
  id,
  port,
  user: 'deploy',
  auth: 'agent',
  keyPath: '',
  secret: { kind: 'forget' },
  ...extra,
});

const makeKey = () => {
  const folder = temporaryFolder();
  const path = join(folder, 'bad');
  const result = spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', path], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`ssh-keygen failed: ${result.stderr}`);
  return { path, stop: () => rmSync(folder, { recursive: true, force: true }) };
};

async function withAgentService(socket: string, body: (service: Service) => Promise<void>) {
  const service = await startService(temporaryFolder(), { agentSocket: socket });
  try {
    await body(service);
  } finally {
    service.stop();
    rmSync(service.dataFolder, { recursive: true, force: true });
  }
}

const connectTrusted = async (target: Service, id: string, secret: Parameters<Service['connect']>[1] = null): Promise<Server> => {
  await target.connect(id, secret);
  const first = await target.settled(id);
  if (first.connection.status === 'trust') await target.post('/trust', { id, fingerprint: first.connection.fingerprint });
  return target.settled(id);
};

const countAttempts = () => sshd.log().match(/Accepted|Failed|Postponed/g)?.length ?? 0;

test('an SSH agent signs in, runs a command, lists files, and cannot be reached from the remote shell', async () => {
  const agent = await startAgent([sshd.keyPath]);
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('real-agent', sshd.port));
      const before = countAttempts();
      await agentService.connect('real-agent');
      const question = await agentService.settled('real-agent');
      expect(question.connection.status).toBe('trust');
      expect(countAttempts()).toBe(before);
      await agentService.post('/trust', { id: 'real-agent', fingerprint: question.connection.status === 'trust' ? question.connection.fingerprint : '' });
      const connected = await agentService.settled('real-agent', 'connected');
      expect(connected).toMatchObject({ auth: 'agent', keyPath: '', hasSecret: false });
      expect(countAttempts()).toBeGreaterThan(before);
      const shell = connected.shell?.id ?? '';
      await agentService.type('real-agent', shell, "printf 'env-%s\\n' \"${SSH_AUTH_SOCK:-none}\"\r");
      expect(await agentService.output('real-agent', shell, /env-none/)).toContain('env-none');
      const listing = await agentService.post<{ path: string }>('/files/list', { id: 'real-agent', path: '/home/deploy' });
      expect(listing.status).toBe(200);
      expect(listing.body.path).toBe('/home/deploy');
      expect(keptIn(agentService, 'real-agent')).toBeNull();
    });
  } finally {
    agent.stop();
  }
});

test('no agent request is made before host trust, and a controlled agent signs once trusted', async () => {
  const agent = await startFakeAgent({ keys: [sshd.keyPath] });
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('trusted-agent', sshd.port));
      await agentService.connect('trusted-agent');
      const question = await agentService.settled('trusted-agent');
      expect(question.connection.status).toBe('trust');
      expect({ identities: agent.identityRequests, signs: agent.signRequests }).toEqual({ identities: 0, signs: 0 });
      await agentService.post('/trust', { id: 'trusted-agent', fingerprint: question.connection.status === 'trust' ? question.connection.fingerprint : '' });
      const connected = await agentService.settled('trusted-agent', 'connected');
      expect(connected.connection.status).toBe('connected');
      expect(agent.identityRequests).toBeGreaterThan(0);
      expect(agent.signRequests).toBeGreaterThan(0);
    });
  } finally {
    agent.stop();
  }
});

test('an empty agent and an agent with only a refused key fail with the same message', async () => {
  const bad = makeKey();
  const agent = await startFakeAgent({ keys: [] });
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('no-agent-key', sshd.port));
      const empty = await connectTrusted(agentService, 'no-agent-key');
      expect(empty.connection).toEqual({
        status: 'failed',
        title: 'Could not sign in',
        message: '127.0.0.1 did not accept any key from the SSH agent for the user deploy. Load the right key in the agent, or choose Private key in Edit server.',
      });
      expect(agent.identityRequests).toBeGreaterThan(0);
      agent.setKeys([bad.path]);
      await agentService.connect('no-agent-key');
      const refused = await agentService.settled('no-agent-key', 'failed');
      expect(refused.connection).toEqual({
        status: 'failed',
        title: 'Could not sign in',
        message: '127.0.0.1 did not accept any key from the SSH agent for the user deploy. Load the right key in the agent, or choose Private key in Edit server.',
      });
      expect(agent.signRequests).toBe(0);
      expect(keptIn(agentService, 'no-agent-key')).toBeNull();
    });
  } finally {
    agent.stop();
    bad.stop();
  }
});

test('a missing or unreachable agent socket fails before host trust with the agent message', async () => {
  const folder = temporaryFolder();
  try {
    for (const agentSocket of ['', join(folder, 'missing.sock')]) {
      await withAgentService(agentSocket, async (agentService) => {
        await agentService.save(agentFields('missing-agent', sshd.port));
        const failed = await connectTrusted(agentService, 'missing-agent');
        expect(failed.connection).toEqual({
          status: 'failed',
          title: 'Could not use the SSH agent',
          message: 'The SSH agent is not running, or it cannot be reached. Start it and load your key, or choose Private key in Edit server.',
        });
        expect(await agentService.server('missing-agent')).toMatchObject({ trust: null });
      });
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('an agent that refuses to sign fails with the agent message, not the generic connection error', async () => {
  const agent = await startFakeAgent({ keys: [sshd.keyPath], sign: 'refuse' });
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('refusing-agent', sshd.port));
      const failed = await connectTrusted(agentService, 'refusing-agent');
      expect(agent.signRequests).toBeGreaterThan(0);
      expect(failed.connection).toEqual({
        status: 'failed',
        title: 'Could not use the SSH agent',
        message: 'The SSH agent did not sign with the key for 127.0.0.1. Try again, or choose Private key in Edit server.',
      });
    });
  } finally {
    agent.stop();
  }
});

test('cancelling a held signing request closes its agent socket and a new attempt stays connected', async () => {
  const agent = await startFakeAgent({ keys: [sshd.keyPath] });
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('held-sign', sshd.port));
      expect((await connectTrusted(agentService, 'held-sign')).connection.status).toBe('connected');
      await agentService.post('/disconnect', { id: 'held-sign' });
      expect((await agentService.settled('held-sign')).connection.status).toBe('idle');
      agent.setSign('hold');
      const signsBefore = agent.signRequests;
      await agentService.connect('held-sign');
      await within(() => agent.signRequests > signsBefore);
      expect(agent.signRequests).toBe(signsBefore + 1);
      expect((await agentService.server('held-sign')).connection.status).toBe('connecting');
      await agentService.post('/disconnect', { id: 'held-sign' });
      expect((await agentService.settled('held-sign')).connection.status).toBe('idle');
      await within(() => agent.openSockets === 0);
      agent.release();
      agent.setSign('ok');
      expect((await connectTrusted(agentService, 'held-sign')).connection.status).toBe('connected');
      await Bun.sleep(100);
      expect((await agentService.server('held-sign')).connection.status).toBe('connected');
      await within(() => agent.openSockets === 0);
    });
  } finally {
    agent.stop();
  }
});

test('cancelling a held identity request closes it and late agent callbacks cannot alter a new attempt', async () => {
  const agent = await startFakeAgent({ keys: [sshd.keyPath], identities: 'hold' });
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('held-identity', sshd.port));
      await agentService.connect('held-identity');
      const question = await agentService.settled('held-identity');
      expect(question.connection.status).toBe('trust');
      await agentService.post('/trust', { id: 'held-identity', fingerprint: question.connection.status === 'trust' ? question.connection.fingerprint : '' });
      await within(() => agent.identityRequests > 0);
      expect((await agentService.server('held-identity')).connection.status).toBe('connecting');
      await agentService.post('/disconnect', { id: 'held-identity' });
      expect((await agentService.settled('held-identity')).connection.status).toBe('idle');
      await within(() => agent.openSockets === 0);
      agent.setIdentities('ok');
      const connected = await connectTrusted(agentService, 'held-identity');
      expect(connected.connection.status).toBe('connected');
      const requests = agent.signRequests;
      agent.release();
      await Bun.sleep(100);
      expect((await agentService.server('held-identity')).connection.status).toBe('connected');
      expect(agent.signRequests).toBe(requests);
      await within(() => agent.openSockets === 0);
    });
  } finally {
    agent.stop();
  }
});

test('with the pinned patch a signed agent key followed by a second step reports the second-code message and stops offering keys', async () => {
  const bad = makeKey();
  const agent = await startFakeAgent({ keys: [sshd.keyPath, bad.path] });
  const server = await startSecondStepServer();
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('second-step', server.port));
      const failed = await connectTrusted(agentService, 'second-step');
      expect(failed.connection).toEqual({
        status: 'failed',
        title: 'This sign-in is not supported yet',
        message: '127.0.0.1 asks for something besides the agent key, such as a second code.',
      });
      expect(agent.signRequests).toBe(1);
      expect(server.state).toEqual({ queries: 1, signed: 1, prompts: 0 });
    });
  } finally {
    server.stop();
    agent.stop();
    bad.stop();
  }
});

test('too many agent keys answered by an OpenSSH disconnect still reports the no-key message', async () => {
  const bad = makeKey();
  const limited = await startSshd({ sshdArgs: ['-o', 'MaxAuthTries=1'] });
  const agent = await startFakeAgent({ keys: [bad.path, limited.keyPath] });
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(agentFields('attempt-limit', limited.port));
      const failed = await connectTrusted(agentService, 'attempt-limit');
      expect(failed.connection).toEqual({
        status: 'failed',
        title: 'Could not sign in',
        message: '127.0.0.1 did not accept any key from the SSH agent for the user deploy. Load the right key in the agent, or choose Private key in Edit server.',
      });
    });
  } finally {
    agent.stop();
    limited.stop();
    bad.stop();
  }
});

test('agent servers refuse direct secrets and key paths, and switching to agent clears the saved secret', async () => {
  const bad = makeKey();
  const agent = await startFakeAgent({ keys: [sshd.keyPath] });
  try {
    await withAgentService(agent.socket, async (agentService) => {
      await agentService.save(admin('switch-agent', { secret: { kind: 'set', value: PASSWORD } }));
      expect(keptIn(agentService, 'switch-agent')).toBe(PASSWORD);
      const switched = await agentService.save(agentFields('switch-agent', sshd.port));
      expect(switched.status).toBe(200);
      expect((await agentService.server('switch-agent')).hasSecret).toBe(false);
      expect(keptIn(agentService, 'switch-agent')).toBeNull();

      const withSecret = await agentService.save(agentFields('bad-secret', sshd.port, { secret: { kind: 'set', value: 'x' } }));
      expect(withSecret.status).toBe(400);
      expect(withSecret.body.error?.code).toBe('BAD_FIELD');
      expect(withSecret.body.error?.fields).toEqual({ secret: 'SSH agent sign-in does not use a password.' });
      const withPath = await agentService.save(agentFields('bad-path', sshd.port, { keyPath: '/tmp/not-used' }));
      expect(withPath.status).toBe(400);
      expect(withPath.body.error?.code).toBe('BAD_FIELD');
      expect(withPath.body.error?.fields).toEqual({ keyPath: 'SSH agent sign-in does not use a key file.' });

      await agentService.save(agentFields('typed-secret', sshd.port));
      const connected = await connectTrusted(agentService, 'typed-secret', { value: 'must not be stored', isSaved: true });
      expect(connected.connection.status).toBe('connected');
      expect((await agentService.server('typed-secret')).hasSecret).toBe(false);
      expect(keptIn(agentService, 'typed-secret')).toBeNull();
      const saved = readFileSync(join(agentService.dataFolder, 'servers.json'), 'utf8');
      expect(saved).not.toContain('must not be stored');
      const state = await agentService.post<State>('/state', { directory: null });
      expect(JSON.stringify(state.body)).not.toContain('must not be stored');
    });
  } finally {
    agent.stop();
    bad.stop();
  }
});

test('an agent server stays connectable after a service restart', async () => {
  const folder = temporaryFolder();
  const agent = await startFakeAgent({ keys: [sshd.keyPath] });
  try {
    const first = await startService(folder, { agentSocket: agent.socket });
    await first.save(agentFields('restart-agent', sshd.port));
    expect((await connectTrusted(first, 'restart-agent')).connection.status).toBe('connected');
    first.stop();
    const second = await startService(folder, { agentSocket: agent.socket });
    try {
      await second.connect('restart-agent');
      expect((await second.settled('restart-agent', 'connected')).connection.status).toBe('connected');
    } finally {
      second.stop();
    }
  } finally {
    agent.stop();
    rmSync(folder, { recursive: true, force: true });
  }
});
