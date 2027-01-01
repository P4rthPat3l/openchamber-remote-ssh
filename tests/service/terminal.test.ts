import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import type { ChangedEvent, ReadAnswer, TerminalLogAnswer } from '../../src/contract.ts';
import { CWD_OSC } from '../../src/shell.ts';
import { startService, startSshd, stopServices, temporaryFolder, type Service, type Sshd } from './harness.ts';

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

const shellId = (server: { shell: { id: string } | null }) => server.shell?.id ?? '';

test('a saved server opens a terminal, and exit ends the session', async () => {
  const shell = shellId(await service.open(sshd, { id: 'first' }));
  await service.type('first', shell, 'echo one$((1+1))three\r');
  expect(await service.output('first', shell, /one2three/)).toContain('one2three');
  await service.type('first', shell, 'exit 3\r');
  expect((await service.settled('first', 'ended')).connection).toMatchObject({ reason: 'exit' });
  // What was on screen stays readable, and nothing more can be typed.
  expect(await service.output('first', shell, /one2three/)).toContain('exit 3');
  expect((await service.type('first', shell, 'x')).body.error?.code).toBe('STALE');
});

test('terminal scrollback saves as a private new file in Downloads or home', async () => {
  const text = new TextEncoder().encode('scroll one\nscroll two\n');
  const saved = await service.bytes<TerminalLogAnswer>('/terminal/log?server=prod%20box', text);
  expect(saved.status).toBe(200);
  expect(saved.body).toEqual({ folder: '~', name: expect.stringMatching(/^remote-ssh-prod-box-\d{8}-\d{6}\.log$/) });
  const first = join(service.home, saved.body.name);
  expect(readFileSync(first, 'utf8')).toBe('scroll one\nscroll two\n');
  expect(statSync(first).mode & 0o777).toBe(0o600);

  const downloads = join(service.home, 'Downloads');
  mkdirSync(downloads);
  const inside = await service.bytes<TerminalLogAnswer>('/terminal/log?server=../../etc/passwd', text);
  expect(inside.status).toBe(200);
  expect(inside.body.folder).toBe('~/Downloads');
  expect(inside.body.name).toMatch(/^remote-ssh-[\w.-]+-\d{8}-\d{6}\.log$/);
  expect(inside.body.name).not.toContain('/');
  expect(readFileSync(join(downloads, inside.body.name), 'utf8')).toBe('scroll one\nscroll two\n');
});

test('a trusted server connects without a question', async () => {
  await service.open(sshd, { id: 'known' });
  await service.post('/disconnect', { id: 'known' });
  await service.connect('known');
  expect((await service.settled('known')).connection.status).toBe('connected');
});

test('trusting works once, for the fingerprint shown and the address it was shown for', async () => {
  const fields = { id: 'trust', port: sshd.port, keyPath: sshd.keyPath };
  await service.save(fields);
  const ask = async () => {
    await service.connect('trust');
    const { connection } = await service.settled('trust');
    return connection.status === 'trust' ? connection.fingerprint : '';
  };
  const fingerprint = await ask();
  expect(fingerprint).toMatch(/^SHA256:[\w+/]{43}$/);
  expect((await service.post('/trust', { id: 'trust', fingerprint: 'SHA256:other' })).body.error?.code).toBe('STALE');
  // The address changes while the question is open.
  await service.save({ ...fields, host: 'localhost' });
  expect((await service.post('/trust', { id: 'trust', fingerprint })).body.error?.code).toBe('STALE');
  expect(await ask()).toBe(fingerprint);
  const answers = await Promise.all([1, 2].map(() => service.post('/trust', { id: 'trust', fingerprint })));
  expect(answers.map(({ status }) => status).toSorted()).toEqual([200, 400]);
  expect((await service.settled('trust', 'connected')).shell).not.toBeNull();
});

test('a changed host key is shown before anything is sent, and an added one is not a change', async () => {
  const other = await startSshd();
  try {
    // First trusted by its only key, of the kind that is asked for last.
    other.exec('sh', '-c', "mkdir -p /etc/ssh/sshd_config.d; echo 'HostKey /etc/ssh/ssh_host_rsa_key' > /etc/ssh/sshd_config.d/key.conf");
    await other.reload();
    await service.open(other, { id: 'moved' });
    await service.post('/disconnect', { id: 'moved' });
    other.exec('sh', '-c', "echo 'HostKey /etc/ssh/ssh_host_ed25519_key' >> /etc/ssh/sshd_config.d/key.conf");
    await other.reload();
    await service.connect('moved');
    expect((await service.settled('moved')).connection.status).toBe('connected');
    await service.post('/disconnect', { id: 'moved' });

    other.exec('sh', '-c', "rm /etc/ssh/ssh_host_*; ssh-keygen -A");
    await other.reload();
    const before = other.log().match(/Accepted|Failed|Postponed/g)?.length;
    await service.connect('moved');
    const { connection } = await service.settled('moved');
    if (connection.status !== 'trust') throw new Error(JSON.stringify(connection));
    expect(connection.trusted?.fingerprint).toMatch(/^SHA256:/);
    expect(connection.trusted?.fingerprint).not.toBe(connection.fingerprint);
    expect(other.log().match(/Accepted|Failed|Postponed/g)?.length).toBe(before);
  } finally {
    other.stop();
  }
}, 60_000);

test('connecting twice keeps the terminal, and two servers keep their output apart', async () => {
  const one = shellId(await service.open(sshd, { id: 'one' }));
  const two = shellId(await service.open(sshd, { id: 'two' }));
  await service.connect('one');
  expect(shellId(await service.server('one'))).toBe(one);
  await service.type('one', one, 'echo from-$((10+1))\r');
  await service.type('two', two, 'echo from-$((20+2))\r');
  expect(await service.output('one', one, /from-11/)).not.toContain('from-22');
  expect(await service.output('two', two, /from-22/)).not.toContain('from-11');
});

test('a key press is answered at once', async () => {
  const shell = shellId(await service.open(sshd, { id: 'quick' }));
  await service.output('quick', shell, /\$ /);
  const times: number[] = [];
  let resolve = () => {};
  service.listen((event: ChangedEvent) => event.terminals['quick'] && resolve());
  for (let index = 0; index < 15; index += 1) {
    await Bun.sleep(80);
    const echoed = new Promise<void>((done) => {
      resolve = done;
    });
    const start = performance.now();
    await service.type('quick', shell, 'a');
    await echoed;
    times.push(performance.now() - start);
  }
  expect(times.toSorted((a, b) => a - b)[7]).toBeLessThan(25);
});

test('a flood arrives complete, and its positions are announced', async () => {
  const announced: number[] = [];
  service.listen((event: ChangedEvent) => announced.push(event.terminals['flood'] ?? 0));
  const shell = shellId(await service.open(sshd, { id: 'flood' }));
  await service.type('flood', shell, 'seq 1 750000; echo DO""NE\r');
  const text = await service.output('flood', shell, /DONE/, 30_000);
  const numbers = text.slice(text.indexOf('1\r\n2\r\n')).split('\r\n').slice(0, 750_000);
  expect(numbers.every((value, index) => value === String(index + 1))).toBe(true);
  // The last one follows within the interval between two events.
  await Bun.sleep(200);
  expect(Math.max(...announced)).toBe((await service.server('flood')).shell?.end ?? 0);
}, 40_000);

test('a program keeps running when the window stops reading, and reading starts at what is kept', async () => {
  const shell = shellId(await service.open(sshd, { id: 'left' }));
  await service.type('left', shell, 'seq 1 600000 && touch /tmp/finished\r');
  await service.output('left', shell, /\r\n100\r\n/);
  for (const start = Date.now(); ; await Bun.sleep(200)) {
    if (sshd.exec('sh', '-c', 'ls /tmp').includes('finished')) break;
    if (Date.now() - start > 20_000) throw new Error('the program is still held back');
  }
  await Bun.sleep(300);
  const { body } = await service.post<ReadAnswer>('/terminal/read', { id: 'left', shell, after: 0 });
  expect(body.from).toBeGreaterThan(1_000_000);
}, 40_000);

test('the terminal opens in the folder of the server, and at home when it is gone', async () => {
  for (const [id, folder, expected] of [['quote', "/srv/it's here", "/srv/it's here"], ['gone', '/srv/gone', '/home/deploy'], ['home', '~', '/home/deploy'], ['inside', '~/work', '/home/deploy/work']] as const) {
    if (id === 'inside') sshd.exec('mkdir', '-p', '/home/deploy/work');
    const shell = shellId(await service.open(sshd, { id, folder }));
    await service.type(id, shell, 'echo "<$PWD>"\r');
    expect(await service.output(id, shell, /<\/.*>/)).toContain(`<${expected}>`);
  }
});

test('the terminal reports its folder after startup and cd for bash and fish', async () => {
  for (const user of ['deploy', 'fisher']) {
    const id = `cwd-${user}`;
    const shell = shellId(await service.open(sshd, { id, user, folder: '/srv/files' }));
    await service.output(id, shell, new RegExp(`\\x1b\\]${CWD_OSC};/srv/files\\x07`));
    await service.type(id, shell, 'cd /srv\r');
    expect(await service.output(id, shell, new RegExp(`\\x1b\\]${CWD_OSC};/srv\\x07`))).toContain(`\x1b]${CWD_OSC};/srv\x07`);
  }
});

test('a folder name cannot run a command, also in a fish login shell', async () => {
  // In single quotes, fish reads a backslash as an escape, and sh does not.
  const folder = String.raw`/srv/\';touch PWNED;#`;
  sshd.exec('mkdir', folder);
  sshd.exec('chmod', '777', folder);
  for (const user of ['deploy', 'fisher']) {
    const id = `hostile-${user}`;
    const shell = shellId(await service.open(sshd, { id, user, folder }));
    await service.type(id, shell, 'echo "<$PWD>"\r');
    expect(await service.output(id, shell, /<\/.*>/)).toContain(`<${folder}>`);
  }
  expect(sshd.exec('find', '/home', '/srv', '-name', 'PWNED')).toBe('');
});

test('the size follows the window last typed in', async () => {
  const shell = shellId(await service.open(sshd, { id: 'size' }));
  const resize = (viewer: string, cols: number, isFocused: boolean) => service.post('/terminal/size', { id: 'size', shell, viewer, cols, rows: 30, isFocused });
  // The other window is resized while the command waits, so nothing typed can put the size back.
  await service.post('/terminal/input', { id: 'size', shell, viewer: 'a', cols: 100, rows: 30, data: 'sleep 1; echo "<$(stty size)>"\r' });
  await resize('b', 120, false);
  expect(await service.output('size', shell, /<[\d ]+>/)).toContain('<30 100>');
  await service.post('/terminal/input', { id: 'size', shell, viewer: 'b', cols: 120, rows: 30, data: 'echo "[$(stty size)]"\r' });
  expect(await service.output('size', shell, /\[[\d ]+\]/)).toContain('[30 120]');
});

test('a server that stops answering reconnects automatically when it answers again', async () => {
  const other = await startSshd();
  try {
    const firstShell = (await service.open(other, { id: 'frozen' })).shell?.id;
    other.docker('pause');
    const start = Date.now();
    for (;;) {
      const { connection, shell } = await service.server('frozen');
      if (connection.status === 'reconnecting' || (connection.status === 'connecting' && connection.isReconnecting)) {
        expect(shell?.id).toBe(firstShell);
        break;
      }
      if (Date.now() - start > 70_000) throw new Error('the paused server was not reported as lost');
      await Bun.sleep(50);
    }
    other.docker('unpause');
    for (;;) {
      const { connection, shell } = await service.server('frozen');
      if (connection.status === 'connected' && shell?.id !== firstShell) break;
      if (Date.now() - start > 110_000) throw new Error('the paused server did not reconnect');
      await Bun.sleep(50);
    }
  } finally {
    other.stop();
  }
}, 120_000);

test('connecting can be cancelled, and gives up after 20 seconds', async () => {
  const silent = createServer().listen(0, '127.0.0.1');
  await new Promise((resolve) => silent.once('listening', resolve));
  const address = silent.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  await service.save({ id: 'silent', port, keyPath: sshd.keyPath });
  await service.connect('silent');
  await service.post('/disconnect', { id: 'silent' });
  expect((await service.server('silent')).connection.status).toBe('idle');
  await service.connect('silent');
  const start = Date.now();
  expect((await service.settled('silent', 'failed', 25_000)).connection).toMatchObject({ title: 'Could not reach the server' });
  expect(Date.now() - start).toBeGreaterThan(15_000);
  silent.close();
}, 40_000);

test('a failure says what failed', async () => {
  const wrongKey = join(service.dataFolder, 'not-a-key');
  writeFileSync(wrongKey, '-----BEGIN PRIVATE KEY-----\nhello');
  const cases = [
    [{ user: 'nobody' }, 'Could not sign in', 'for the user nobody'],
    [{ port: 1 }, 'Could not reach the server', 'on port 1'],
    [{ host: 'no-such-host.invalid' }, 'Could not find the server', 'no-such-host.invalid'],
    [{ keyPath: wrongKey }, 'Could not read the key', `${wrongKey} cannot be used`],
  ] as const;
  for (const [index, [change, title, part]] of cases.entries()) {
    const id = `failure-${index}`;
    await service.save({ id, port: sshd.port, keyPath: sshd.keyPath, ...change });
    await service.connect(id);
    let { connection } = await service.settled(id);
    if (connection.status === 'trust') {
      await service.post('/trust', { id, fingerprint: connection.fingerprint });
      ({ connection } = await service.settled(id));
    }
    expect(connection).toMatchObject({ status: 'failed', title, message: expect.stringContaining(part) });
  }
}, 30_000);

test('a form with mistakes is refused by field and saves nothing', async () => {
  const { body } = await service.save({ id: 'bad', host: '-oProxyCommand=x', port: 0, user: '', keyPath: '/nope' });
  expect(Object.keys(body.error?.fields ?? {}).toSorted()).toEqual(['host', 'port', 'user']);
  const empty = await service.save({ id: 'bad', auth: 'password', user: '', secret: { kind: 'set', value: '' } });
  expect(Object.keys(empty.body.error?.fields ?? {}).toSorted()).toEqual(['secret', 'user']);
  const folder = temporaryFolder();
  const orphan = join(folder, 'orphan.pub');
  writeFileSync(orphan, readFileSync(`${sshd.keyPath}.pub`));
  try {
    const unmatched = await service.save({ id: 'bad', keyPath: orphan });
    expect(unmatched.body.error?.fields).toEqual({
      keyPath: 'No private key matches this public key. Put the private key beside the public key, or choose the private key instead.',
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  const missing = await service.save({ id: 'bad', keyPath: join(service.dataFolder, 'no-such-key') });
  expect(missing.body.error?.fields).toEqual({ keyPath: 'No private key here. Check the path or choose a key.' });
  expect(service.server('bad')).rejects.toThrow('no server bad');
});

test('servers survive a restart, in a file only the user can read', async () => {
  const folder = temporaryFolder();
  const first = await startService(folder);
  await first.save({ id: 'kept', name: 'shop', keyPath: sshd.keyPath });
  await first.post('/paths/bookmark', { id: 'kept', path: '/srv/files', kind: 'folder', isOn: true });
  await first.post('/paths/recent', { id: 'kept', path: '/srv/files' });
  first.stop();
  expect(statSync(join(folder, 'servers.json')).mode & 0o777).toBe(0o600);
  const second = await startService(folder);
  expect(await second.server('kept')).toMatchObject({
    name: 'shop',
    bookmarks: [{ path: '/srv/files', kind: 'folder' }],
    recents: ['/srv/files'],
    connection: { status: 'idle' },
  });
  second.stop();
});

test('a server file from before bookmarks and recent folders still opens', async () => {
  const folder = temporaryFolder();
  writeFileSync(
    join(folder, 'servers.json'),
    JSON.stringify({
      version: 1,
      lastFolder: null,
      servers: [
        {
          id: 'old',
          name: 'old',
          host: '127.0.0.1',
          port: sshd.port,
          user: 'deploy',
          auth: 'key',
          keyPath: sshd.keyPath,
          folder: '',
          jumpId: null,
          project: null,
          hasSecret: false,
          secretRevision: 0,
          trust: null,
        },
      ],
    }),
  );
  const old = await startService(folder);
  expect(await old.server('old')).toMatchObject({ name: 'old', bookmarks: [], recents: [], connection: { status: 'idle' } });
  old.stop();
});

test('a saved list that cannot be read is reported and never overwritten', async () => {
  const folder = temporaryFolder();
  writeFileSync(join(folder, 'servers.json'), '{ broken');
  const broken = await startService(folder);
  const { error } = (await broken.post('/state', { directory: null })).body;
  expect(error?.code).toBe('BAD_STORE');
  expect(error?.message).toEndWith('then restart OpenChamber.');
  expect((await broken.save({ id: 'new', keyPath: sshd.keyPath })).status).toBe(400);
  expect(readFileSync(join(folder, 'servers.json'), 'utf8')).toBe('{ broken');
  broken.stop();
});

test('a chat without a project has no project of its own', async () => {
  const directory = join(service.dataFolder, 'chats/2026-12-25/session-d1f51c34');
  mkdirSync(directory, { recursive: true });
  await service.save({ id: 'chat', keyPath: sshd.keyPath, directory });
  expect((await service.server('chat')).project).toBeNull();
  expect((await service.post<{ project: string | null }>('/state', { directory })).body.project).toBeNull();
});

test('a server of one project shows in its worktrees and nowhere else', async () => {
  const root = temporaryFolder();
  const repo = join(root, 'repo');
  const git = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-C', repo, ...args]);
  mkdirSync(join(repo, 'sub'), { recursive: true });
  git('init', '-q');
  git('commit', '-q', '--allow-empty', '-m', 'base');
  git('worktree', 'add', '-q', join(root, 'tree'));
  mkdirSync(join(root, 'plain'));
  await service.save({ id: 'mine', keyPath: sshd.keyPath, directory: join(repo, 'sub') });
  const shows = async (directory: string | null) =>
    (await service.post<{ servers: { id: string }[] }>('/state', { directory })).body.servers.some(({ id }) => id === 'mine');
  expect(await Promise.all([repo, join(root, 'tree'), join(root, 'plain'), null].map(shows))).toEqual([true, true, false, false]);
  rmSync(root, { recursive: true, force: true });
});
