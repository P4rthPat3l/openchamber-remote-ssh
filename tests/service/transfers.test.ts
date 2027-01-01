import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ssh2 from 'ssh2';
import type { ChangedEvent, LocalAnswer, LocalFilesAnswer, ReadAnswer, State, Transfer, TransferAnswer, UploadCheckAnswer } from '../../src/contract.ts';
import { attributes, startFake, startProxy, startService, startSshd, stopServices, temporaryFolder, type Service, type Sshd } from './harness.ts';

const MB = 1024 * 1024;
const PART = 8 * MB;
let sshd: Sshd;
let service: Service;
let proxy: Awaited<ReturnType<typeof startProxy>>;
/** Where downloads of the tests go. */
let local: string;
let shell = '';
const folders: string[] = [];
const temporary = () => {
  const folder = temporaryFolder();
  folders.push(folder);
  return folder;
};

beforeAll(async () => {
  sshd = await startSshd();
  service = await startService();
  folders.push(service.dataFolder);
  proxy = await startProxy(sshd.port);
  local = temporary();
  shell = (await service.open(sshd, { id: 'files' })).shell?.id ?? '';
  // The same server through the proxy.
  await service.open({ ...sshd, port: proxy.port }, { id: 'proxied' });
  remote('mkdir -p /srv/up && chown deploy /srv/up /srv/full');
}, 120_000);

afterEach(async () => {
  proxy.release();
  const transfer = await current();
  if (!transfer) return;
  await service.post('/transfer/cancel', { id: transfer.id });
  await service.post('/transfer/dismiss', { id: transfer.id });
});

afterAll(() => {
  stopServices();
  proxy.stop();
  sshd.stop();
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

const remote = (script: string) => sshd.exec('sh', '-c', script);
/** A folder on the server that belongs to the user, empty. */
const remoteFolder = (name: string) => {
  remote(`rm -rf /srv/up/${name} && mkdir /srv/up/${name} && chown deploy /srv/up/${name}`);
  return `/srv/up/${name}`;
};
const put = (path: string, text: string, mode = '644') => remote(`printf %s '${text}' > ${path} && chown deploy ${path} && chmod ${mode} ${path}`);
const content = (path: string) => remote(`cat '${path}'`);
const modeOf = (path: string) => remote(`stat -c %a ${path}`);
const listed = (path: string) => remote(`ls -A ${path}`).split('\n').filter(Boolean);
const hash = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const staged = (from = service) => readdirSync(join(from.dataFolder, 'uploads'));

const current = async (from = service): Promise<Transfer | null> => (await from.post<State>('/state', { directory: null })).body.transfer;

async function until<T>(read: () => T | Promise<T>, isWanted: (value: T) => boolean, timeout = 15_000): Promise<T> {
  for (const start = Date.now(); ; await Bun.sleep(20)) {
    const value = await read();
    if (isWanted(value)) return value;
    if (Date.now() - start > timeout) throw new Error(`still ${JSON.stringify(value)}`);
  }
}

async function ended(from = service, timeout = 15_000): Promise<Transfer> {
  const transfer = await until(() => current(from), (found) => found?.status !== 'running', timeout);
  if (!transfer) throw new Error('there is no transfer');
  return transfer;
}

type Source = { name: string; data: Buffer };
const source = (name: string, data: string | Buffer): Source => ({ name, data: Buffer.from(data) });

const sendPart = (transfer: string, file: number, offset: number, data: Buffer, to = service) => to.bytes(`/upload/part?transfer=${transfer}&file=${file}&offset=${offset}`, new Uint8Array(data));

/** What the replace question is asked with. A name that the question itself refuses has no version. */
async function asked(folder: string, names: string[], { id = 'files', to = service } = {}) {
  const { body } = await to.post<UploadCheckAnswer>('/upload/check', { id, folder, names });
  return names.map((name) => ({ name, version: body.taken?.find((found) => found.name === name)?.version ?? '' }));
}

/** As the panel does: starts, then hands every file over in parts. */
async function upload(folder: string, files: Source[], { id = 'files', replace = [] as string[], to = service } = {}) {
  const { status, body } = await to.post<TransferAnswer>('/upload/start', { id, folder, files: files.map(({ name, data }) => ({ name, size: data.length })), replace: await asked(folder, replace, { id, to }) });
  if (status !== 200) throw new Error(JSON.stringify(body));
  for (const [index, { data }] of files.entries()) {
    for (let offset = 0; offset < data.length; offset += PART) await sendPart(body.transfer, index, offset, data.subarray(offset, offset + PART), to);
  }
  return body.transfer;
}

const download = (path: string, folder = local, { id = 'files', isReplacing = false, from = service } = {}) => from.post<TransferAnswer>('/download/start', { id, path, folder, isReplacing });
const parts = (folder: string) => readdirSync(folder).filter((name) => name.startsWith('.remote-ssh-'));
const remoteParts = (folder: string) => listed(folder).filter((name) => name.startsWith('.remote-ssh-'));

/** Starts an upload over the proxy and holds it while part of the file is on the server. */
async function heldUpload(folder: string, name: string, options: { replace?: string[]; to?: Service; id?: string } = {}) {
  const held = proxy.hold('service', 2 * MB);
  const transfer = await upload(folder, [source(name, Buffer.alloc(6 * MB, 'n'))], { id: 'proxied', ...options });
  await held;
  return transfer;
}

/** The same for a download of 6 MB. */
async function heldDownload(folder: string, name: string, isReplacing = false) {
  remote(`head -c ${6 * MB} /dev/zero > /srv/up/${name} && chown deploy /srv/up/${name}`);
  const held = proxy.hold('server', 2 * MB);
  const { status, body } = await download(`/srv/up/${name}`, folder, { id: 'proxied', isReplacing });
  if (status !== 200) throw new Error(JSON.stringify(body));
  await held;
  return body.transfer;
}

test('100 MB go up and down unchanged, while the terminal answers', async () => {
  const folder = remoteFolder('big');
  const data = randomBytes(100 * MB);
  let announced = 0;
  const count = ({ isStateChanged }: ChangedEvent) => (announced += Number(isStateChanged));

  let position = (await service.post<ReadAnswer>('/terminal/read', { id: 'files', shell, after: 0 })).body.data.length;
  const slowest = async () => {
    let worst = 0;
    do {
      const start = Date.now();
      await service.type('files', shell, 'x');
      for (;;) {
        const { body } = await service.post<ReadAnswer>('/terminal/read', { id: 'files', shell, after: position });
        position = body.from + body.data.length;
        if (body.data) break;
        await Bun.sleep(5);
      }
      worst = Math.max(worst, Date.now() - start);
      await Bun.sleep(20);
    } while ((await current())?.status === 'running');
    return worst;
  };

  service.listen(count);
  const started = Date.now();
  await upload(folder, [source('big.bin', data)]);
  const whileUp = await slowest();
  expect(await ended()).toMatchObject({ status: 'done', done: data.length, total: data.length });
  // At most four times a second for the progress, and a few for the start, the hand-over and the end.
  expect(announced).toBeLessThanOrEqual(Math.ceil((Date.now() - started) / 250) + 4);
  service.unlisten(count);
  expect(remote(`sha256sum ${folder}/big.bin`).split(' ')[0]).toBe(hash(data));
  expect(staged()).toEqual([]);

  expect((await download(`${folder}/big.bin`)).status).toBe(200);
  const whileDown = await slowest();
  expect(await ended()).toMatchObject({ status: 'done', done: data.length });
  expect(hash(readFileSync(join(local, 'big.bin')))).toBe(hash(data));
  expect(parts(local)).toEqual([]);
  expect(Math.max(whileUp, whileDown)).toBeLessThan(200);
  await service.type('files', shell, '\x15');
  rmSync(join(local, 'big.bin'));
  remote(`rm -rf ${folder}`);
}, 60_000);

test('cancelling an upload over a file leaves it as it was, and no part on either side', async () => {
  const folder = remoteFolder('cancel');
  put(`${folder}/compose.yml`, 'old', '600');
  const id = await heldUpload(folder, 'compose.yml', { replace: ['compose.yml'] });
  expect(remoteParts(folder)).toHaveLength(1);
  await service.post('/transfer/cancel', { id: 'another' });
  expect((await current())?.status).toBe('running');
  await service.post('/transfer/cancel', { id });
  expect(await current()).toBeNull();
  expect(staged()).toEqual([]);
  proxy.release();
  await until(() => listed(folder), (names) => names.length === 1);
  expect(content(`${folder}/compose.yml`)).toBe('old');
  expect(modeOf(`${folder}/compose.yml`)).toBe('600');
});

test('cancelling a download over a file leaves it as it was, and no part', async () => {
  const folder = temporary();
  writeFileSync(join(folder, 'held'), 'mine');
  const id = await heldDownload(folder, 'held', true);
  expect(parts(folder)).toHaveLength(1);
  await service.post('/transfer/cancel', { id });
  await until(() => readdirSync(folder), (names) => names.length === 1);
  proxy.release();
  await Bun.sleep(500);
  expect(readdirSync(folder)).toEqual(['held']);
  expect(readFileSync(join(folder, 'held'), 'utf8')).toBe('mine');
});

test('a file that appears on the server during an upload is not replaced, and one job runs at a time', async () => {
  const folder = remoteFolder('race');
  await heldUpload(folder, 'new.txt');
  put(`${folder}/new.txt`, 'theirs');
  const second = await service.post('/upload/start', { id: 'files', folder, files: [{ name: 'other', size: 1 }], replace: [] });
  expect(second.body.error).toEqual({ code: 'BUSY', message: 'Another upload, download or delete is running. Wait until it ends.' });
  expect((await download('/etc/hostname')).body.error?.code).toBe('BUSY');
  expect((await current())?.status).toBe('running');
  proxy.release();
  expect(await ended()).toMatchObject({ status: 'failed', message: 'new.txt appeared on the server meanwhile, so it was not replaced. Upload it again to replace it.', canRetry: false });
  expect(content(`${folder}/new.txt`)).toBe('theirs');
  await until(() => listed(folder), (names) => names.length === 1);
});

test('a local file that appears during a download is not replaced', async () => {
  const folder = temporary();
  await heldDownload(folder, 'appears');
  writeFileSync(join(folder, 'appears'), 'mine');
  proxy.release();
  expect(await ended()).toMatchObject({ status: 'failed', message: `appears appeared in ${folder} meanwhile, so it was not replaced. Download it again to replace it.`, canRetry: false });
  expect(readdirSync(folder)).toEqual(['appears']);
  expect(readFileSync(join(folder, 'appears'), 'utf8')).toBe('mine');
});

test('a file in the local folder is replaced only when that was agreed, and keeps its permissions', async () => {
  const folder = temporary();
  put('/srv/up/note', 'theirs');
  writeFileSync(join(folder, 'note'), 'mine', { mode: 0o600 });
  const refused = await download('/srv/up/note', folder);
  expect(refused.body.error).toEqual({ code: 'EXISTS', message: `${folder} on this computer already has a file with this name.` });
  expect(await current()).toBeNull();
  expect(readFileSync(join(folder, 'note'), 'utf8')).toBe('mine');
  await download('/srv/up/note', folder, { isReplacing: true });
  expect((await ended()).status).toBe('done');
  expect(readFileSync(join(folder, 'note'), 'utf8')).toBe('theirs');
  expect(statSync(join(folder, 'note')).mode & 0o777).toBe(0o600);

  mkdirSync(join(folder, 'dir-note'));
  put('/srv/up/dir-note', 'x');
  for (const isReplacing of [false, true]) expect((await download('/srv/up/dir-note', folder, { isReplacing })).body.error?.message).toContain('is a folder in');
  expect((await download('/srv/up/note', join(folder, 'nowhere'))).body.error?.message).toBe(`There is no folder at ${folder}/nowhere.`);
  expect(existsSync(join(folder, 'nowhere'))).toBe(false);
});

test('a downloaded file that is private on the server stays private here', async () => {
  const folder = temporary();
  for (const [name, mode] of [['private.env', '600'], ['read-only.key', '400']] as const) {
    put(`/srv/up/${name}`, 'secret', mode);
    await download(`/srv/up/${name}`, folder);
    expect((await ended()).status).toBe('done');
    // The owner can also write it, as with OpenSSH's own download.
    expect(statSync(join(folder, name)).mode & 0o777).toBe(0o600);
  }
});

test('replacing through a link keeps the link, and the permissions of its target', async () => {
  const folder = remoteFolder('links');
  remote(`mkdir ${folder}/releases && chown deploy ${folder}/releases`);
  put(`${folder}/releases/app.conf`, 'old', '640');
  put(`${folder}/empty`, 'full', '600');
  remote(`ln -s releases/app.conf ${folder}/current && ln -s nowhere ${folder}/dangling`);
  const check = await service.post<UploadCheckAnswer>('/upload/check', { id: 'files', folder, names: ['current', 'new', 'empty'] });
  expect(check.body.taken.map(({ name }) => name)).toEqual(['current', 'empty']);
  await upload(folder, [source('current', 'new'), source('empty', '')], { replace: ['current', 'empty'] });
  expect((await ended()).status).toBe('done');
  expect(remote(`readlink ${folder}/current`)).toBe('releases/app.conf');
  expect(content(`${folder}/releases/app.conf`)).toBe('new');
  expect(modeOf(`${folder}/releases/app.conf`)).toBe('640');
  expect(remote(`stat -c '%s %a' ${folder}/empty`)).toBe('0 600');

  await upload(folder, [source('dangling', 'x')], { replace: ['dangling'] });
  expect((await ended()).message).toContain('dangling');
  expect(remote(`readlink ${folder}/dangling`)).toBe('nowhere');
  expect(remoteParts(folder)).toEqual([]);
});

test('a folder on the server is never replaced', async () => {
  const folder = remoteFolder('folders');
  remote(`mkdir ${folder}/sub && ln -s sub ${folder}/to-sub`);
  for (const name of ['sub', 'to-sub']) {
    const check = await service.post('/upload/check', { id: 'files', folder, names: [name] });
    expect(check.body.error?.message).toBe(`${name} is a folder in ${folder}, and a folder is not replaced.`);
    await upload(folder, [source(name, 'x')], { replace: [name] });
    expect((await ended()).status).toBe('failed');
  }
  expect(remote(`stat -c %F ${folder}/sub`)).toBe('directory');
  expect(remote(`readlink ${folder}/to-sub`)).toBe('sub');
  await until(() => listed(`${folder}/sub`), (names) => names.length === 0);
});

test('agreeing to replace one name does not cover another', async () => {
  const folder = remoteFolder('agreed');
  put(`${folder}/a`, 'old a');
  put(`${folder}/b`, 'old b');
  await upload(folder, [source('a', 'new a'), source('b', 'new b')], { replace: ['a'] });
  expect(await ended()).toMatchObject({ status: 'failed', name: 'b', index: 1, message: 'b appeared on the server meanwhile, so it was not replaced. Upload it again to replace it.' });
  expect(content(`${folder}/a`)).toBe('new a');
  expect(content(`${folder}/b`)).toBe('old b');
});

test('several files stop at the one that fails, and Try again goes on from there', async () => {
  remote(`rm -rf /srv/full/* && head -c 900000 /dev/zero > /srv/full/filler`);
  const big = Buffer.alloc(500_000, 'n');
  const id = await upload('/srv/full', [source('one', '1'), source('two', big), source('three', '3')]);
  expect(await ended()).toMatchObject({ status: 'failed', name: 'two', index: 1, count: 3, total: big.length + 2, canRetry: true });
  expect(listed('/srv/full')).toEqual(['filler', 'one']);
  // What was sent is not sent again.
  put('/srv/full/one', 'changed since');
  remote('rm /srv/full/filler');
  await service.post('/transfer/retry', { id });
  expect(await ended()).toMatchObject({ status: 'done', done: big.length + 2 });
  expect(content('/srv/full/one')).toBe('changed since');
  expect([content('/srv/full/two'), content('/srv/full/three')]).toEqual([big.toString(), '3']);
  expect(staged()).toEqual([]);
  remote('rm /srv/full/*');
});

test('a file that changed after it was agreed to is not replaced', async () => {
  const folder = remoteFolder('edited');
  put(`${folder}/a`, 'old');
  await heldUpload(folder, 'a', { replace: ['a'] });
  put(`${folder}/a`, 'edited meanwhile');
  proxy.release();
  expect(await ended()).toMatchObject({ status: 'failed', message: 'a changed on the server meanwhile, so it was not replaced. Upload it again to replace it.', canRetry: false });
  expect(content(`${folder}/a`)).toBe('edited meanwhile');
  await until(() => listed(folder), (names) => names.length === 1);

  const target = temporary();
  writeFileSync(join(target, 'mine'), 'old');
  await heldDownload(target, 'mine', true);
  writeFileSync(join(target, 'mine'), 'edited meanwhile');
  proxy.release();
  expect(await ended()).toMatchObject({ status: 'failed', message: `mine changed in ${target} meanwhile, so it was not replaced. Download it again to replace it.`, canRetry: false });
  expect(readdirSync(target)).toEqual(['mine']);
  expect(readFileSync(join(target, 'mine'), 'utf8')).toBe('edited meanwhile');
});

test('a file is compared with the one the question was about, also when its turn comes later', async () => {
  const folder = remoteFolder('turn');
  put(`${folder}/b`, 'old');
  put(`${folder}/precious`, 'keep me');
  const held = proxy.hold('service', 2 * MB);
  await upload(folder, [source('a', Buffer.alloc(6 * MB, 'n')), source('b', 'new')], { id: 'proxied', replace: ['b'] });
  await held;
  for (const [name, newName] of [['b', 'b.bak'], ['precious', 'b']]) expect((await service.post('/files/rename', { id: 'files', folder, name, newName })).status).toBe(200);
  proxy.release();
  expect(await ended()).toMatchObject({ status: 'failed', name: 'b', message: 'b changed on the server meanwhile, so it was not replaced. Upload it again to replace it.' });
  expect(content(`${folder}/b`)).toBe('keep me');

  put(`${folder}/c`, 'old');
  const replace = await asked(folder, ['c']);
  put(`${folder}/c`, 'edited while the question was open');
  const { body } = await service.post<TransferAnswer>('/upload/start', { id: 'files', folder, files: [{ name: 'c', size: 1 }], replace });
  await sendPart(body.transfer, 0, 0, Buffer.from('x'));
  expect((await ended()).message).toContain('c changed on the server meanwhile');
  expect(content(`${folder}/c`)).toBe('edited while the question was open');
});

test('Try again does not replace a file that changed since the first try', async () => {
  const folder = remoteFolder('later');
  put(`${folder}/a`, 'old');
  const up = await heldUpload(folder, 'a', { replace: ['a'] });
  proxy.cut();
  expect((await ended()).canRetry).toBe(true);
  put(`${folder}/a`, 'edited since');
  await service.connect('proxied');
  await service.settled('proxied', 'connected');
  await service.post('/transfer/retry', { id: up });
  expect((await ended()).message).toContain('a changed on the server meanwhile');
  expect(content(`${folder}/a`)).toBe('edited since');
  await service.post('/transfer/dismiss', { id: up });

  const target = temporary();
  writeFileSync(join(target, 'afterwards'), 'old');
  const down = await heldDownload(target, 'afterwards', true);
  proxy.cut();
  expect((await ended()).canRetry).toBe(true);
  writeFileSync(join(target, 'afterwards'), 'edited since');
  await service.connect('proxied');
  await service.settled('proxied', 'connected');
  await service.post('/transfer/retry', { id: down });
  expect((await ended()).message).toContain('afterwards changed in');
  expect(readFileSync(join(target, 'afterwards'), 'utf8')).toBe('edited since');
});

test('a file that does not say how large it is, is not saved as an empty one', async () => {
  const folder = temporary();
  writeFileSync(join(folder, 'version'), 'mine');
  await download('/proc/version', folder, { isReplacing: true });
  expect((await ended()).message).toBe('version does not say how large it is, so it cannot be downloaded.');
  expect(readdirSync(folder)).toEqual(['version']);
  expect(readFileSync(join(folder, 'version'), 'utf8')).toBe('mine');
});

test('of two downloads started at once, one runs', async () => {
  const folder = temporary();
  const answers = await Promise.all(['/etc/hostname', '/etc/passwd'].map((path) => download(path, folder)));
  expect(answers.map(({ body }) => body.error?.code ?? 'started').toSorted()).toEqual(['BUSY', 'started']);
  expect((await ended()).status).toBe('done');
  expect(readdirSync(folder)).toHaveLength(1);
});

test('names with spaces, quotes, a leading dash and emoji, and empty files, go both ways', async () => {
  const folder = remoteFolder('names');
  const files = [source('with space', 'a'), source('it\'s "quoted"', 'b'), source('-dash', 'c'), source('😀 ünï.txt', 'd'), source('empty', '')];
  await upload(folder, files);
  expect((await ended()).status).toBe('done');
  expect(listed(folder).toSorted()).toEqual(files.map(({ name }) => name).toSorted());
  const target = temporary();
  for (const { name, data } of files) {
    expect((await download(`${folder}/${name}`, target)).status).toBe(200);
    expect((await ended()).status).toBe('done');
    expect(readFileSync(join(target, name), 'utf8')).toBe(data.toString());
  }
  expect(readdirSync(target)).toHaveLength(files.length);
});

test('a name that leads elsewhere is refused in both directions, and so is a part that does not fit', async () => {
  const folder = remoteFolder('hostile');
  for (const name of ['', '.', '..', '../up', 'a/b', 'nul\0']) {
    const { body } = await service.post('/upload/start', { id: 'files', folder, files: [{ name, size: 1 }], replace: [] });
    expect({ name, code: body.error?.code }).toEqual({ name, code: 'BAD_REQUEST' });
  }
  for (const path of ['/srv/up/..', '/srv/up/.', '/srv/up/', '/srv/up/nul\0']) {
    expect((await download(path)).body.error?.message).toContain('no usable file name');
  }
  const twins = await service.post('/upload/start', { id: 'files', folder, files: [{ name: 'a', size: 1 }, { name: 'a', size: 1 }], replace: [] });
  expect(twins.body.error?.message).toBe('Two of the files are named a. Upload them one at a time.');
  for (const size of [-1, 1.5]) expect((await service.post('/upload/start', { id: 'files', folder, files: [{ name: 'a', size }], replace: [] })).status).toBe(400);
  expect((await download('/dev/zero')).body.error?.message).toBe('/dev/zero is not a regular file, so it cannot be downloaded.');

  const { body } = await service.post<TransferAnswer>('/upload/start', { id: 'files', folder, files: [{ name: 'a', size: 4 }, { name: 'b', size: 1 }], replace: [] });
  const code = async (transfer: string, file: number, offset: number, text: string) => (await sendPart(transfer, file, offset, Buffer.from(text))).body.error?.code;
  expect(await code('another', 0, 0, 'ab')).toBe('STALE');
  expect(await code(body.transfer, 0, 2, 'ab')).toBe('BAD_REQUEST');
  expect(await code(body.transfer, 1, 0, 'a')).toBe('BAD_REQUEST');
  expect(await code(body.transfer, 0, 0, 'abcde')).toBe('BAD_REQUEST');
  expect(await code(body.transfer, 0, 0, 'ab')).toBeUndefined();
  expect(await code(body.transfer, 0, 0, 'ab')).toBe('BAD_REQUEST');
  expect(await code(body.transfer, 0, 2, 'cd')).toBeUndefined();
  expect(await code(body.transfer, 1, 0, 'e')).toBeUndefined();
  expect((await ended()).status).toBe('done');
  expect(content(`${folder}/a`)).toBe('abcd');
  expect(await code(body.transfer, 1, 0, 'e')).toBe('STALE');
});

test('a folder or file that may not be used fails with a plain message', async () => {
  await upload('/etc', [source('mine', 'x')]);
  expect((await ended()).message).toBe('The user deploy is not allowed to write in /etc, so mine was not uploaded.');
  const before = content('/etc/hostname');
  await upload('/etc', [source('hostname', 'x')], { replace: ['hostname'] });
  expect((await ended()).status).toBe('failed');
  expect(content('/etc/hostname')).toBe(before);

  await upload('/srv/gone', [source('mine', 'x')]);
  expect((await ended()).message).toBe('The folder /srv/gone is gone on 127.0.0.1, so mine was not uploaded.');

  await download('/etc/shadow');
  expect((await ended()).message).toBe('The user deploy is not allowed to read shadow.');
  expect(existsSync(join(local, 'shadow'))).toBe(false);

  const folder = temporary();
  writeFileSync(join(folder, 'hostname'), 'mine');
  chmodSync(folder, 0o500);
  try {
    await download('/etc/hostname', folder, { isReplacing: true });
    expect((await ended()).message).toBe(`You are not allowed to write in ${folder} on this computer, so hostname was not saved.`);
    expect(readdirSync(folder)).toEqual(['hostname']);
    expect(readFileSync(join(folder, 'hostname'), 'utf8')).toBe('mine');
  } finally {
    chmodSync(folder, 0o700);
  }
});

test('a full disk on the server leaves the old file and no part', async () => {
  put('/srv/full/db.sql', 'old', '600');
  await upload('/srv/full', [source('db.sql', Buffer.alloc(3 * MB, 'n'))], { replace: ['db.sql'] });
  expect((await ended()).message).toBe('127.0.0.1 refused to write db.sql. Its disk may be full.');
  await until(() => listed('/srv/full'), (names) => names.length === 1);
  expect(content('/srv/full/db.sql')).toBe('old');
});

test('a full disk on this computer leaves the old file and no part', async () => {
  const folder = temporary();
  const own = await startService(temporary(), { smallDisk: folder });
  await own.open(sshd, { id: 'full' });
  writeFileSync(own.inside(join(folder, 'db.sql')), 'mine');
  remote(`head -c ${3 * MB} /dev/zero > /srv/up/db.sql && chown deploy /srv/up/db.sql`);
  await download('/srv/up/db.sql', folder, { id: 'full', isReplacing: true, from: own });
  expect((await ended(own)).message).toBe('The disk of this computer is full, so db.sql was not saved.');
  await until(() => readdirSync(own.inside(folder)), (names) => names.length === 1);
  expect(readFileSync(own.inside(join(folder, 'db.sql')), 'utf8')).toBe('mine');
  own.stop();
});

test('a full disk during the hand-over says so', async () => {
  const data = temporary();
  const own = await startService(data, { smallDisk: join(data, 'uploads') });
  await own.open(sshd, { id: 'full' });
  const folder = remoteFolder('staging');
  put(`${folder}/db.sql`, 'old');
  await upload(folder, [source('db.sql', Buffer.alloc(3 * MB, 'n'))], { id: 'full', replace: ['db.sql'], to: own });
  expect(await ended(own)).toMatchObject({ message: 'The disk of this computer is full, so db.sql was not uploaded.', canRetry: false });
  expect(content(`${folder}/db.sql`)).toBe('old');
  own.stop();
});

test('a lost connection fails the job, and Try again works after reconnecting', async () => {
  const folder = remoteFolder('lost');
  put(`${folder}/site.tar`, 'old', '600');
  const id = await heldUpload(folder, 'site.tar', { replace: ['site.tar'] });
  proxy.cut();
  expect(await ended()).toMatchObject({ status: 'failed', message: 'The connection to 127.0.0.1 was lost, so site.tar was not uploaded.', canRetry: true });
  expect(content(`${folder}/site.tar`)).toBe('old');
  expect((await service.post('/transfer/retry', { id })).body.error).toEqual({ code: 'STALE', message: 'Connect to 127.0.0.1 first.' });
  await service.connect('proxied');
  await service.settled('proxied', 'connected');
  await service.post('/transfer/retry', { id });
  expect((await ended()).status).toBe('done');
  expect(remote(`sha256sum ${folder}/site.tar`).split(' ')[0]).toBe(hash(Buffer.alloc(6 * MB, 'n')));
  expect(modeOf(`${folder}/site.tar`)).toBe('600');
});

test('a connection lost during a download leaves no part, and Disconnect fails the job too', async () => {
  const folder = temporary();
  writeFileSync(join(folder, 'dump'), 'mine');
  const id = await heldDownload(folder, 'dump', true);
  await service.post('/disconnect', { id: 'proxied' });
  expect(await ended()).toMatchObject({ status: 'failed', message: 'The connection to 127.0.0.1 was lost, so dump was not downloaded.', canRetry: true });
  await until(() => readdirSync(folder), (names) => names.length === 1);
  expect(readFileSync(join(folder, 'dump'), 'utf8')).toBe('mine');
  proxy.release();
  await service.connect('proxied');
  await service.settled('proxied', 'connected');
  await service.post('/transfer/retry', { id });
  expect((await ended()).status).toBe('done');
  expect(statSync(join(folder, 'dump')).size).toBe(6 * MB);
});

test('a connection lost during the hand-over can be retried once the rest has arrived', async () => {
  const folder = remoteFolder('handover');
  const { body } = await service.post<TransferAnswer>('/upload/start', { id: 'proxied', folder, files: [{ name: 'a', size: 4 }], replace: [] });
  await sendPart(body.transfer, 0, 0, Buffer.from('ab'));
  await service.post('/disconnect', { id: 'proxied' });
  expect(await ended()).toMatchObject({ status: 'failed', canRetry: false });
  await service.connect('proxied');
  await service.settled('proxied', 'connected');
  await sendPart(body.transfer, 0, 2, Buffer.from('cd'));
  expect((await current())?.canRetry).toBe(true);
  await service.post('/transfer/retry', { id: body.transfer });
  expect((await ended()).status).toBe('done');
  expect(content(`${folder}/a`)).toBe('abcd');
});

test('a killed service leaves the old files, and the next one empties what it had staged', async () => {
  const data = temporary();
  const first = await startService(data);
  await first.open({ ...sshd, port: proxy.port }, { id: 'killed' });
  const folder = remoteFolder('killed');
  put(`${folder}/app`, 'old', '755');
  await heldUpload(folder, 'app', { replace: ['app'], to: first, id: 'killed' });
  expect(staged(first)).toHaveLength(1);
  await first.kill();
  proxy.release();
  await Bun.sleep(500);
  expect(content(`${folder}/app`)).toBe('old');
  expect(modeOf(`${folder}/app`)).toBe('755');
  const second = await startService(data);
  expect(staged(second)).toEqual([]);
  expect(await current(second)).toBeNull();
  second.stop();
});

test('after a minute of silence a job fails: from a window that went away, or a server that stopped answering', async () => {
  // It answers for itself, but never opens the file.
  const fake = await startFake((sftp) => {
    sftp.on('REALPATH', (id, path) => sftp.name(id, [{ filename: path, longname: '', attrs: attributes(0o040755) }]));
    sftp.on('OPEN', () => {});
  });
  const other = await startService(temporary());
  await other.open({ ...sshd, port: fake.port }, { id: 'silent' });
  await upload('/x', [source('a', 'new')], { id: 'silent', to: other });
  const folder = remoteFolder('gone');
  put(`${folder}/a`, 'old');
  const start = Date.now();
  const { body } = await service.post<TransferAnswer>('/upload/start', { id: 'files', folder, files: [{ name: 'a', size: 4 }], replace: await asked(folder, ['a']) });
  await sendPart(body.transfer, 0, 0, Buffer.from('ab'));
  const transfer = await ended(service, 70_000);
  expect(Date.now() - start).toBeGreaterThan(59_000);
  expect(transfer).toMatchObject({ status: 'failed', message: 'The upload was interrupted before OpenChamber had all of it. Choose the files again.', canRetry: false });
  expect((await sendPart(body.transfer, 0, 2, Buffer.from('cd'))).body.error?.code).toBe('STALE');
  expect(content(`${folder}/a`)).toBe('old');
  await service.post('/transfer/dismiss', { id: body.transfer });
  expect(await current()).toBeNull();
  expect(staged()).toEqual([]);
  expect(await ended(other)).toMatchObject({ status: 'failed', message: '127.0.0.1 stopped answering, so a was not uploaded.', canRetry: true });
  fake.stop();
  other.stop();
}, 90_000);

test('a server without the posix-rename extension does not replace a file', async () => {
  const asked: string[] = [];
  const fake = await startFake((sftp) => {
    const { OK, NO_SUCH_FILE } = ssh2.utils.sftp.STATUS_CODE;
    sftp.on('REALPATH', (id, path) => sftp.name(id, [{ filename: path, longname: '', attrs: attributes(0o040755) }]));
    for (const stat of ['STAT', 'LSTAT'] as const) sftp.on(stat, (id: number, path: string) => (path === '/x/a' ? sftp.attrs(id, attributes(0o100644, 3)) : sftp.status(id, NO_SUCH_FILE)));
    sftp.on('OPEN', (id, path) => {
      asked.push(`open ${path}`);
      sftp.handle(id, Buffer.from('part'));
    });
    for (const request of ['WRITE', 'FSETSTAT', 'SETSTAT', 'CLOSE'] as const) sftp.on(request, (id: number) => sftp.status(id, OK));
    sftp.on('RENAME', (id, from, to) => {
      asked.push(`rename ${from} ${to}`);
      sftp.status(id, OK);
    });
    sftp.on('REMOVE', (id, path) => {
      asked.push(`remove ${path}`);
      sftp.status(id, OK);
    });
  });
  await service.open({ ...sshd, port: fake.port }, { id: 'plain' });
  await upload('/x', [source('a', 'new')], { id: 'plain', replace: ['a'] });
  expect((await ended()).message).toBe('This server cannot replace a file in one step. Delete the old file first.');
  await until(() => asked, (all) => all.some((line) => line.startsWith('remove')));
  const part = asked[0]?.replace('open ', '') ?? '';
  expect(part).toStartWith('/x/.remote-ssh-');
  // The old file is not opened, renamed or removed.
  expect(asked).toEqual([`open ${part}`, `remove ${part}`]);
  fake.stop();
});

test('a disk without hard links still takes a new file, and keeps one that appeared', async () => {
  const data = temporary();
  const preload = join(data, 'no-links.mjs');
  // A copy under the real name would leave half a file there when the service is killed, which this one stands for.
  writeFileSync(
    preload,
    `import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
fs.promises.link = async () => { throw Object.assign(new Error('no hard links'), { code: 'EPERM' }); };
fs.promises.copyFile = (from, to) => new Promise(() => fs.writeFileSync(to, 'half'));
syncBuiltinESMExports();
`,
  );
  const own = await startService(data, { preload });
  await own.open({ ...sshd, port: proxy.port }, { id: 'fat' });
  const folder = temporary();
  put('/srv/up/stick', 'theirs');
  await download('/srv/up/stick', folder, { id: 'fat', from: own });
  expect((await ended(own)).status).toBe('done');
  expect(readdirSync(folder)).toEqual(['stick']);
  expect(readFileSync(join(folder, 'stick'), 'utf8')).toBe('theirs');

  rmSync(join(folder, 'stick'));
  remote(`head -c ${6 * MB} /dev/zero > /srv/up/stick`);
  const held = proxy.hold('server', 2 * MB);
  await download('/srv/up/stick', folder, { id: 'fat', from: own });
  await held;
  writeFileSync(join(folder, 'stick'), 'mine');
  proxy.release();
  expect((await ended(own)).message).toContain('stick appeared in');
  expect(readdirSync(folder)).toEqual(['stick']);
  expect(readFileSync(join(folder, 'stick'), 'utf8')).toBe('mine');
  own.stop();
});

test('local key files are listed with hidden entries, folders, files and links', async () => {
  const own = await startService(temporary());
  const files = async (path: string | null) => (await own.post<LocalFilesAnswer>('/local/files', { path })).body;
  const ssh = join(own.home, '.ssh');
  mkdirSync(join(ssh, 'tokens'), { recursive: true });
  mkdirSync(join(ssh, '.hidden-folder'));
  writeFileSync(join(ssh, 'id_example'), 'key');
  writeFileSync(join(ssh, '.hidden-key'), 'key');
  writeFileSync(join(ssh, 'tokens/token'), 'token');

  const initial = await files(null);
  expect(initial).toMatchObject({ folder: ssh, more: 0, selected: null, home: own.home, sshFolder: ssh });
  expect(initial.entries.map(({ kind }) => kind)).toEqual(['folder', 'folder', 'file', 'file']);
  expect(initial.entries.filter(({ kind }) => kind === 'folder').map(({ name }) => name).toSorted()).toEqual(['.hidden-folder', 'tokens']);
  expect(initial.entries.filter(({ kind }) => kind === 'file').map(({ name }) => name).toSorted()).toEqual(['.hidden-key', 'id_example']);

  const keys = join(own.home, 'keys');
  for (const folder of ['folder2', 'folder10', 'sub']) mkdirSync(join(keys, folder), { recursive: true });
  for (const name of ['a key', 'b2', 'b10']) writeFileSync(join(keys, name), name);
  symlinkSync('sub', join(keys, 'link-folder'));
  symlinkSync('a key', join(keys, 'link-file'));
  symlinkSync('missing', join(keys, 'broken'));
  expect(await files(keys)).toEqual({
    folder: keys,
    entries: [
      { name: 'folder2', kind: 'folder' },
      { name: 'folder10', kind: 'folder' },
      { name: 'link-folder', kind: 'folder' },
      { name: 'sub', kind: 'folder' },
      { name: 'a key', kind: 'file' },
      { name: 'b2', kind: 'file' },
      { name: 'b10', kind: 'file' },
      { name: 'link-file', kind: 'file' },
    ],
    more: 0,
    selected: null,
    home: own.home,
    sshFolder: ssh,
  });
  expect(await files(join(keys, 'a key'))).toMatchObject({ folder: keys, selected: 'a key' });
  expect(await files('~/.ssh/id_example')).toMatchObject({ folder: ssh, selected: 'id_example' });
  expect(await files('~')).toMatchObject({ folder: own.home, selected: null });
  expect((await files(join(keys, 'sub', 'missing'))).folder).toBe(join(keys, 'sub'));
  expect((await files(join(own.home, 'nowhere', 'missing'))).folder).toBe(ssh);

  const denied = join(own.home, 'denied');
  mkdirSync(denied);
  chmodSync(denied, 0o000);
  try {
    expect(await own.post('/local/files', { path: denied })).toMatchObject({
      status: 400,
      body: { error: { code: 'FAILED', message: `You are not allowed to open ${denied}.` } },
    });
  } finally {
    chmodSync(denied, 0o700);
  }
  own.stop();
});

test('local key file listing falls back to home when ~/.ssh is missing', async () => {
  const own = await startService(temporary());
  rmSync(join(own.home, '.ssh'), { recursive: true, force: true });
  expect((await own.post<LocalFilesAnswer>('/local/files', { path: null })).body).toEqual({
    folder: own.home,
    entries: [],
    more: 0,
    selected: null,
    home: own.home,
    sshFolder: null,
  });
  own.stop();
});

test('local key file listing caps a large folder and keeps the named file selected', async () => {
  const own = await startService(temporary());
  const folder = join(own.home, 'many');
  mkdirSync(folder);
  for (let index = 0; index < 1002; index += 1) writeFileSync(join(folder, `key-${index}`), '');
  const files = async (path: string | null) => (await own.post<LocalFilesAnswer>('/local/files', { path })).body;
  const capped = await files(folder);
  expect(capped.entries).toHaveLength(1000);
  expect(capped.more).toBe(2);
  expect(capped.entries.at(-1)?.name).toBe('key-999');
  const selected = await files(join(folder, 'key-1001'));
  expect(selected.selected).toBe('key-1001');
  expect(selected.entries).toHaveLength(1000);
  expect(selected.entries.at(-1)).toEqual({ name: 'key-1001', kind: 'file' });
  expect(selected.more).toBe(2);
  expect(selected.entries.some(({ name }) => name === 'key-999')).toBe(false);
  own.stop();
});

test('local folders are listed, and the last one is remembered', async () => {
  const data = temporary();
  const first = await startService(data);
  const list = async (from: Service, folder: string | null) => (await from.post<LocalAnswer>('/local/list', { folder })).body;
  // Without a Downloads folder it is the home folder.
  expect(await list(first, null)).toMatchObject({ folder: first.home, downloads: first.home, home: first.home });
  const downloads = join(first.home, 'Downloads');
  mkdirSync(join(downloads, 'b10'), { recursive: true });
  for (const name of ['b2', 'Alpha', '.hidden']) mkdirSync(join(downloads, name));
  writeFileSync(join(downloads, 'a file'), '');
  symlinkSync('b2', join(downloads, 'link'));
  symlinkSync('a file', join(downloads, 'file-link'));
  expect(await list(first, null)).toEqual({ folder: downloads, folders: ['Alpha', 'b2', 'b10', 'link'], downloads, home: first.home });
  expect((await first.post('/local/list', { folder: join(downloads, 'none') })).body.error?.message).toBe(`There is no folder at ${downloads}/none.`);

  await first.open(sshd, { id: 'kept' });
  put('/srv/up/kept', 'x');
  await download('/srv/up/kept', join(downloads, 'b2'), { id: 'kept', from: first });
  expect((await ended(first)).folder).toBe('~/Downloads/b2');
  first.stop();
  const second = await startService(data);
  expect((await list(second, null)).folder).toBe(join(downloads, 'b2'));
  rmSync(join(downloads, 'b2'), { recursive: true });
  expect((await list(second, null)).folder).toBe(downloads);
  second.stop();
});

test('a folder on a drive that does not answer is reported, before the host would stop the service', async () => {
  const data = temporary();
  const dead = join(data, 'dead-mount');
  mkdirSync(dead);
  const preload = join(data, 'dead.mjs');
  writeFileSync(
    preload,
    `import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
for (const name of ['stat', 'lstat', 'readdir']) {
  const real = fs.promises[name];
  fs.promises[name] = (path, ...rest) => (String(path).includes('dead-mount') ? new Promise(() => {}) : real(path, ...rest));
}
syncBuiltinESMExports();
`,
  );
  writeFileSync(join(data, 'servers.json'), JSON.stringify({ version: 1, lastFolder: dead, servers: [] }));
  const own = await startService(data, { preload });
  mkdirSync(join(own.home, '.config'), { recursive: true });
  writeFileSync(join(own.home, '.config/user-dirs.dirs'), `XDG_DOWNLOAD_DIR="${dead}"\n`);
  const start = Date.now();
  // The last folder and Downloads are passed over.
  expect((await own.post<LocalAnswer>('/local/list', { folder: null })).body.folder).toBe(own.home);
  expect((await own.post('/local/list', { folder: dead })).body.error).toEqual({ code: 'TIMEOUT', message: `${dead} on this computer does not answer.` });
  expect((await own.post('/local/files', { path: dead })).body.error).toEqual({ code: 'TIMEOUT', message: `${dead} on this computer does not answer.` });
  await own.open(sshd, { id: 'dead' });
  expect((await download('/etc/hostname', dead, { id: 'dead', from: own })).body.error?.code).toBe('TIMEOUT');
  expect(await current(own)).toBeNull();
  expect(Date.now() - start).toBeLessThan(20_000);
  own.stop();
}, 30_000);

test('a folder can be added on this computer, and nothing there is overwritten', async () => {
  const folder = temporary();
  writeFileSync(join(folder, 'file'), 'mine');
  mkdirSync(join(folder, 'full'));
  writeFileSync(join(folder, 'full/kept'), 'kept');
  const add = async (name: string, where = folder) => (await service.post('/local/folder', { folder: where, name })).body.error;
  expect(await add('new folder')).toBeUndefined();
  expect(statSync(join(folder, 'new folder')).isDirectory()).toBe(true);
  for (const name of ['file', 'full', 'new folder']) expect(await add(name)).toEqual({ code: 'EXISTS', message: `${name} already exists here. Choose another name.` });
  for (const name of ['', '..', 'a/b']) expect((await add(name))?.code).toBeDefined();
  expect((await add('x', join(folder, 'nowhere')))?.message).toBe(`There is no folder at ${folder}/nowhere.`);
  chmodSync(folder, 0o500);
  try {
    expect((await add('denied'))?.message).toBe(`You are not allowed to create a folder in ${folder}.`);
  } finally {
    chmodSync(folder, 0o700);
  }
  expect(readdirSync(folder).toSorted()).toEqual(['file', 'full', 'new folder']);
  expect([readFileSync(join(folder, 'file'), 'utf8'), readFileSync(join(folder, 'full/kept'), 'utf8')]).toEqual(['mine', 'kept']);
});

test('removing a server drops its job', async () => {
  await service.open({ ...sshd, port: proxy.port }, { id: 'removed' });
  const folder = remoteFolder('removed');
  await heldUpload(folder, 'a', { id: 'removed' });
  await service.post('/server/remove', { id: 'removed' });
  expect(await current()).toBeNull();
  expect(staged()).toEqual([]);
});
