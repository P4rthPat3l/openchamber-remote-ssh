import { afterAll, beforeAll, expect, test } from 'bun:test';
import { rmSync } from 'node:fs';
import ssh2 from 'ssh2';
import type { DeleteRequest, FileAnswer, ListAnswer, State, Transfer } from '../../src/contract.ts';
import { attributes, startFake, startProxy, startService, startSshd, stopServices, type Service, type Sshd } from './harness.ts';

let sshd: Sshd;
let service: Service;
let shell = '';

beforeAll(async () => {
  sshd = await startSshd();
  service = await startService();
  shell = (await service.open(sshd, { id: 'files', folder: '/srv/files' })).shell?.id ?? '';
}, 120_000);

afterAll(() => {
  stopServices();
  sshd.stop();
  rmSync(service.dataFolder, { recursive: true, force: true });
});

const list = (path: string, id = 'files') => service.post<ListAnswer>('/files/list', { id, path });
const read = (path: string, id = 'files') => service.post<FileAnswer>('/files/read', { id, path });
const names = async (path: string, id?: string) => (await list(path, id)).body.entries.map(({ name }) => name);

test('a folder lists folders first, then files, both in natural order, with what links point to', async () => {
  const { body } = await list('');
  expect(body.path).toBe('/srv/files');
  expect(body.more).toBe(0);
  expect(body.entries.map(({ name }) => name)).toEqual([
    'Beta', 'empty', 'folder-link', 'locked', 'sub',
    ...['-dash', '.hidden', 'Alpha', 'archive.bin', 'dangling', 'exact.txt', 'file-link', 'file2', 'file10', 'it\'s "quoted"', 'latin1.txt', 'long.log', 'notes.txt', 'over.txt', 'pipe', 'with space'].toSorted(
      new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare,
    ),
  ]);
  const entry = (name: string) => body.entries.find((candidate) => candidate.name === name);
  expect(entry('folder-link')).toMatchObject({ kind: 'folder', isLink: true });
  expect(entry('file-link')).toMatchObject({ kind: 'file', isLink: true, size: entry('notes.txt')?.size });
  expect(entry('dangling')).toMatchObject({ kind: 'other', isLink: true });
  expect(entry('pipe')).toMatchObject({ kind: 'other', isLink: false });
  expect(entry('over.txt')).toMatchObject({ kind: 'file', isLink: false, size: 1_048_577 });
  expect(entry('notes.txt')?.modifiedAt).toBeGreaterThan(Date.UTC(2020, 0));
});

test('a path is answered absolute, and follows links', async () => {
  expect(await names('/srv/files/folder-link')).toEqual(['inner', 'inside.txt']);
  expect((await list('/srv/files/folder-link')).body.path).toBe('/srv/files/sub');
  expect((await list('/srv/files/sub/..')).body.path).toBe('/srv/files');
  expect((await list('~')).body.path).toBe('/home/deploy');
  expect((await list('~/projects')).body.path).toBe('/home/deploy/projects');
  expect((await list('/srv/empty-not-there/..')).body.error?.code).toBe('NOT_FOUND');
});

test('an empty path is the folder of the server, which may be the home folder', async () => {
  for (const [id, folder, path] of [['home', '', '/home/deploy'], ['tilde', '~', '/home/deploy'], ['below', '~/projects', '/home/deploy/projects']] as const) {
    await service.open(sshd, { id, folder });
    expect((await list('', id)).body.path).toBe(path);
  }
  await service.save({ id: 'home', port: sshd.port, keyPath: sshd.keyPath, folder: '/srv/gone' });
  expect((await list('', 'home')).body.error).toEqual({ code: 'NOT_FOUND', message: 'There is no folder at /srv/gone.' });
});

test('a missing folder, a file in place of a folder and a folder without permission say so', async () => {
  expect((await list('/srv/nothing')).body.error).toEqual({ code: 'NOT_FOUND', message: 'There is no folder at /srv/nothing.' });
  expect((await list('/srv/files/notes.txt')).body.error).toEqual({ code: 'NOT_FOUND', message: 'There is no folder at /srv/files/notes.txt.' });
  expect((await list('/srv/files/locked')).body.error).toEqual({ code: 'DENIED', message: 'The user deploy is not allowed to read it.' });
  expect((await read('/srv/files/locked/secret.txt')).body.error?.code).toBe('DENIED');
  expect((await read('/etc/shadow')).body.error?.code).toBe('DENIED');
  expect((await read('/srv/files/nothing')).body.error).toEqual({ code: 'NOT_FOUND', message: 'There is no file at /srv/files/nothing.' });
});

test('a folder with more than 5,000 items gives 5,000 and says how many more', async () => {
  const { body } = await list('/srv/many');
  expect(body.entries).toHaveLength(5000);
  expect(body.more).toBe(1);
  expect(body.entries.slice(0, 3).map(({ name }) => name)).toEqual(['1', '2', '3']);
  expect(body.entries.at(-1)?.name).toBe('5000');
});

test('a text file up to 1 MB is read, also through a link and with an odd name', async () => {
  expect((await read('/srv/files/file-link')).body).toEqual({ path: '/srv/files/file-link', size: 28, kind: 'text', text: 'first line\nnaïve 😀 text\n' });
  for (const name of ['with space', 'it\'s "quoted"', '-dash']) expect((await read(`/srv/files/${name}`)).body).toMatchObject({ kind: 'text', text: '' });
  const exact = (await read('/srv/files/exact.txt')).body;
  expect(exact).toMatchObject({ kind: 'text', size: 1_048_576 });
  expect(exact.kind === 'text' && exact.text === 'a'.repeat(1_048_576)).toBe(true);
  expect((await read('/srv/files/over.txt')).body).toEqual({ path: '/srv/files/over.txt', size: 1_048_577, kind: 'large' });
  // The server names a size of 0 for these.
  expect((await read('/proc/version')).body).toMatchObject({ kind: 'text', text: expect.stringContaining('Linux') });
});

test('a file that is not UTF-8 text is binary', async () => {
  expect((await read('/srv/files/archive.bin')).body).toEqual({ path: '/srv/files/archive.bin', size: 4, kind: 'binary' });
  expect((await read('/srv/files/latin1.txt')).body).toMatchObject({ kind: 'binary' });
});

test('only a regular file is opened', async () => {
  for (const path of ['/srv/files/pipe', '/srv/files/sub', '/dev/zero']) {
    expect((await read(path)).body.error).toEqual({ code: 'FAILED', message: `${path} is not a regular file, so it cannot be opened.` });
  }
});

test('one channel serves a connection, and a new one follows when it dies', async () => {
  const opened = () => sshd.log().match(/subsystem 'sftp'/g)?.length ?? 0;
  await service.open(sshd, { id: 'channel' });
  const before = opened();
  await Promise.all([list('/srv', 'channel'), list('/tmp', 'channel')]);
  await read('/srv/files/notes.txt', 'channel');
  expect(opened()).toBe(before + 1);
  // The newest process that serves SFTP is this channel's.
  sshd.exec('sh', '-c', `kill $(ps -o pid,args | grep '[d]eploy@internal-sftp' | tail -n 1 | awk '{print $1}')`);
  await Bun.sleep(500);
  expect((await list('/srv', 'channel')).status).toBe(200);
  expect(opened()).toBe(before + 2);
  await service.post('/disconnect', { id: 'channel' });
  expect((await list('/srv', 'channel')).body.error?.code).toBe('STALE');
  await service.connect('channel');
  await service.settled('channel', 'connected');
  expect((await list('/srv', 'channel')).status).toBe(200);
});

test('a server that does not answer gives TIMEOUT, and files and the terminal work again afterwards', async () => {
  expect((await list('/srv')).status).toBe(200);
  sshd.docker('pause');
  const start = Date.now();
  const answers = await Promise.all([list('/srv'), read('/srv/files/notes.txt')]).finally(() => sshd.docker('unpause'));
  expect(Date.now() - start).toBeLessThan(16_000);
  for (const { body } of answers) expect(body.error).toMatchObject({ code: 'TIMEOUT', message: expect.stringContaining('127.0.0.1 did not answer in time.') });
  expect((await list('/srv/files/sub')).body.path).toBe('/srv/files/sub');
  await service.type('files', shell, 'echo awake-$((1+1))\r');
  await service.output('files', shell, /awake-2/);
}, 30_000);

const FILE = 0o100644;

test('names that would leave the folder are dropped, and the size a server names is not trusted', async () => {
  const fake = await startFake((sftp) => {
    let isListed = false;
    sftp.on('REALPATH', (id) => sftp.name(id, [{ filename: '/x', longname: '', attrs: attributes(0o040755) }]));
    sftp.on('OPENDIR', (id) => sftp.handle(id, Buffer.from('folder')));
    sftp.on('READDIR', (id) => {
      if (isListed) return sftp.status(id, ssh2.utils.sftp.STATUS_CODE.EOF);
      isListed = true;
      sftp.name(id, ['.', '..', '', '../etc', 'a/b', 'kept'].map((filename) => ({ filename, longname: filename, attrs: attributes(FILE) })));
    });
    sftp.on('STAT', (id) => sftp.attrs(id, attributes(FILE, 3)));
    sftp.on('OPEN', (id) => sftp.handle(id, Buffer.from('file')));
    // It never ends.
    sftp.on('READ', (id, _handle, _offset, length) => sftp.data(id, Buffer.alloc(Math.min(length, 32_000), 'a')));
    sftp.on('CLOSE', (id) => sftp.status(id, ssh2.utils.sftp.STATUS_CODE.OK));
  });
  await service.open({ ...sshd, port: fake.port }, { id: 'hostile' });
  expect(await names('', 'hostile')).toEqual(['kept']);
  expect((await read('/x/kept', 'hostile')).body).toEqual({ path: '/x/kept', size: 1_048_577, kind: 'large' });
  fake.stop();
});

test('all steps of a request share one deadline', async () => {
  const fake = await startFake((sftp) => {
    const timers: NodeJS.Timeout[] = [];
    const later = (answer: () => void) => timers.push(setTimeout(answer, 9000));
    // The service closes the channel when it gives up.
    sftp.on('close', () => timers.forEach(clearTimeout));
    // Each step alone would be in time.
    sftp.on('REALPATH', (id) => later(() => sftp.name(id, [{ filename: '/x', longname: '', attrs: attributes(0o040755) }])));
    sftp.on('OPENDIR', (id) => later(() => sftp.handle(id, Buffer.from('folder'))));
  });
  await service.open({ ...sshd, port: fake.port }, { id: 'slow' });
  const start = Date.now();
  expect((await list('', 'slow')).body.error?.code).toBe('TIMEOUT');
  expect(Date.now() - start).toBeLessThan(16_000);
  expect((await service.server('slow')).connection.status).toBe('connected');
  fake.stop();
}, 30_000);

test('a request that runs late does not make another one answer wrongly', async () => {
  const fake = await startFake((sftp) => {
    let isListed = false;
    sftp.on('REALPATH', (id, path) => {
      if (path !== '/late') sftp.name(id, [{ filename: path, longname: '', attrs: attributes(0o040755) }]);
    });
    sftp.on('OPENDIR', (id) => sftp.handle(id, Buffer.from('folder')));
    sftp.on('READDIR', (id) => {
      if (isListed) return sftp.status(id, ssh2.utils.sftp.STATUS_CODE.EOF);
      isListed = true;
      sftp.name(id, [{ filename: 'link', longname: 'link', attrs: attributes(0o120777) }]);
    });
    sftp.on('CLOSE', (id) => sftp.status(id, ssh2.utils.sftp.STATUS_CODE.OK));
    // Where the link leads is never answered.
    sftp.on('STAT', () => {});
  });
  await service.open({ ...sshd, port: fake.port }, { id: 'overlap' });
  const late = list('/late', 'overlap');
  await Bun.sleep(5000);
  const other = await list('/other', 'overlap');
  expect((await late).body.error?.code).toBe('TIMEOUT');
  expect(other.body.error).toEqual({ code: 'FAILED', message: 'The file connection to 127.0.0.1 was closed. Try again.' });
  fake.stop();
}, 30_000);

test('a server without SFTP says so, and keeps its terminal', async () => {
  const fake = await startFake(null);
  await service.open({ ...sshd, port: fake.port }, { id: 'no-files' });
  expect((await list('', 'no-files')).body.error?.message).toBe('127.0.0.1 does not offer access to files (SFTP).');
  expect((await service.server('no-files')).connection.status).toBe('connected');
  fake.stop();
});

test('a file the server names too large is refused without reading it', async () => {
  let isOpened = false;
  const fake = await startFake((sftp) => {
    sftp.on('STAT', (id) => sftp.attrs(id, attributes(FILE, 5_000_000)));
    sftp.on('OPEN', (id) => {
      isOpened = true;
      sftp.status(id, ssh2.utils.sftp.STATUS_CODE.FAILURE);
    });
  });
  await service.open({ ...sshd, port: fake.port }, { id: 'huge' });
  expect((await read('/x/huge', 'huge')).body).toEqual({ path: '/x/huge', size: 5_000_000, kind: 'large' });
  expect(isOpened).toBe(false);
  fake.stop();
});

const change = (route: 'rename' | 'folder' | 'file' | 'delete', body: object, id = 'files') => service.post(`/files/${route}`, { id, ...body });
const sh = (script: string) => sshd.exec('sh', '-c', script);
/** A folder of the user with what the script makes in it. */
const scene = (name: string, script: string) => {
  const folder = `/srv/change/${name}`;
  sh(`rm -rf ${folder} && mkdir -p ${folder} && cd ${folder} && ${script} && chown -hR deploy /srv/change`);
  return folder;
};
/** Everything below a folder, with what each item is, where a link leads and what a file holds. */
const snapshot = (folder: string) =>
  sh(`cd ${folder} && find . | sort | while read -r item; do if [ -h "$item" ]; then echo "$item -> $(readlink "$item")"; elif [ -f "$item" ]; then echo "$item = $(cat "$item")"; else echo "$item $(stat -c %F "$item")"; fi; done`);
const listed = (folder: string) => sh(`ls -A ${folder}`).split('\n').filter(Boolean);

async function ended(): Promise<Transfer> {
  for (const start = Date.now(); ; await Bun.sleep(20)) {
    const { transfer } = (await service.post<State>('/state', { directory: null })).body;
    if (!transfer) throw new Error('there is no transfer');
    if (transfer.status !== 'running') return transfer;
    if (Date.now() - start > 15_000) throw new Error(`still ${JSON.stringify(transfer)}`);
  }
}

async function remove(folder: string, name: string, kind: DeleteRequest['kind'], id = 'files'): Promise<Transfer> {
  const { status, body } = await change('delete', { folder, name, kind }, id);
  if (status !== 200) throw new Error(JSON.stringify(body));
  return ended();
}

const ODD = ['with space', 'it\'s "quoted"', '-dash', '😀 ünï.txt', 'two\nlines', '$(touch pwned)', ' padded '];

test('a new name or folder never takes the place of a file, a folder or a link', async () => {
  const folder = scene('taken', 'echo mine > file && echo other > second && mkdir full empty && echo kept > full/kept && ln -s nowhere dangling && ln -s file link');
  const before = snapshot(folder);
  for (const name of ['second', 'empty', 'full', 'link', 'dangling']) {
    for (const newName of ['file', 'full', 'empty', 'dangling', 'link'].filter((taken) => taken !== name)) {
      expect({ name, newName, error: (await change('rename', { folder, name, newName })).body.error }).toEqual({
        name,
        newName,
        error: { code: 'EXISTS', message: `${newName} already exists here. Choose another name.` },
      });
    }
  }
  for (const name of ['file', 'full', 'empty', 'dangling', 'link']) {
    expect((await change('folder', { folder, name })).body.error).toEqual({ code: 'EXISTS', message: `${name} already exists here. Choose another name.` });
    expect((await change('file', { folder, name })).body.error).toEqual({ code: 'EXISTS', message: `${name} already exists here. Choose another name.` });
  }
  expect((await change('rename', { folder, name: 'file', newName: 'file' })).status).toBe(200);
  expect(snapshot(folder)).toBe(before);
});

test('rename and new folder take any name the server takes, and a link is renamed itself', async () => {
  const folder = scene('odd', 'echo x > start && mkdir target && ln -s target link');
  let name = 'start';
  for (const newName of ODD) {
    expect((await change('rename', { folder, name, newName })).status).toBe(200);
    expect(await names(folder)).toContain(newName);
    name = newName;
  }
  for (const made of ODD.map((odd) => `new ${odd}`)) {
    expect((await change('folder', { folder, name: made })).status).toBe(200);
    expect((await list(folder)).body.entries.find((entry) => entry.name === made)?.kind).toBe('folder');
  }
  expect((await change('rename', { folder, name: 'link', newName: 'moved' })).status).toBe(200);
  expect(sh(`readlink ${folder}/moved`)).toBe('target');
  expect(await names(folder)).not.toContain('pwned');
  expect((await names(folder)).length).toBe(ODD.length + 3);
});

test('new file makes an empty file, takes odd names and leaves what is there alone', async () => {
  const folder = scene('newfile', 'echo kept > kept');
  expect((await change('file', { folder, name: 'empty.txt' })).status).toBe(200);
  expect((await list(folder)).body.entries.find(({ name }) => name === 'empty.txt')).toMatchObject({ kind: 'file', isLink: false, size: 0 });
  expect(sh(`stat -c %s ${folder}/empty.txt`)).toBe('0');
  for (const odd of ODD) expect((await change('file', { folder, name: odd })).status).toBe(200);
  expect((await list(folder)).body.entries.filter(({ kind }) => kind === 'file')).toHaveLength(ODD.length + 2);
  expect(snapshot(folder)).toContain('./kept = kept');
});

test('a name that means another place is refused by rename, new folder, new file and delete', async () => {
  const folder = scene('refused', 'echo x > a && mkdir sub');
  const before = snapshot('/srv/change/refused');
  for (const name of ['', '.', '..', '../refused', 'sub/x', '/', 'a\0b']) {
    for (const [route, body] of [['rename', { folder, name, newName: 'b' }], ['rename', { folder, name: 'a', newName: name }], ['folder', { folder, name }], ['file', { folder, name }], ['delete', { folder, name, kind: 'folder' }]] as const) {
      const answer = await change(route, body);
      expect({ route, name, status: answer.status }).toEqual({ route, name, status: 400 });
    }
  }
  expect((await change('rename', { folder, name: 'a', newName: '..' })).body.error).toEqual({ code: 'BAD_FIELD', message: 'A name cannot be empty, . or .., or hold /.' });
  for (const other of ['', 'refused', '~']) expect((await change('delete', { folder: other, name: 'a', kind: 'file' })).status).toBe(400);
  // A folder that is not the one that was listed, such as through a link.
  sh(`ln -sfn ${folder} /srv/change/alias`);
  for (const other of ['/srv/change/alias', `${folder}/`, `${folder}/sub/..`]) {
    expect((await change('rename', { folder: other, name: 'a', newName: 'b' })).body.error?.message).toBe(`${other} changed meanwhile. Refresh the list and try again.`);
    expect((await change('folder', { folder: other, name: 'b' })).body.error?.code).toBe('FAILED');
    expect((await change('file', { folder: other, name: 'b' })).body.error?.code).toBe('FAILED');
    expect((await remove(other, 'a', 'file')).message).toBe(`${other} changed meanwhile, so nothing was deleted.`);
  }
  expect(snapshot(folder)).toBe(before);
});

test('a name that is not UTF-8 is not changed, nor the file that reads like it', async () => {
  const folder = scene('bytes', `echo raw > "$(printf 'a\\351')" && echo real > "$(printf 'a\\357\\277\\275')"`);
  const before = snapshot(folder);
  const shown = await names(folder);
  expect(shown).toEqual(['a\uFFFD', 'a\uFFFD']);
  for (const [route, body] of [['rename', { folder, name: 'a\uFFFD', newName: 'b' }], ['delete', { folder, name: 'a\uFFFD', kind: 'file' }]] as const) {
    expect((await change(route, body)).body.error?.message).toBe('This name is not valid UTF-8, so it cannot be changed from here. Use the terminal.');
  }
  expect(snapshot(folder)).toBe(before);
});

test('a missing item and a folder without permission say so', async () => {
  const folder = scene('denied', 'true');
  expect((await change('rename', { folder, name: 'gone', newName: 'b' })).body.error).toEqual({ code: 'NOT_FOUND', message: `There is no file or folder at ${folder}/gone.` });
  expect((await change('folder', { folder: `${folder}/gone`, name: 'b' })).body.error).toEqual({ code: 'NOT_FOUND', message: `There is no folder at ${folder}/gone.` });
  expect((await change('file', { folder: `${folder}/gone`, name: 'b' })).body.error).toEqual({ code: 'NOT_FOUND', message: `There is no folder at ${folder}/gone.` });
  const denied = { code: 'DENIED' as const, message: 'The user deploy is not allowed to change this folder.' };
  expect((await change('rename', { folder: '/etc', name: 'hostname', newName: 'b' })).body.error).toEqual(denied);
  expect((await change('folder', { folder: '/etc', name: 'b' })).body.error).toEqual(denied);
  expect((await change('file', { folder: '/etc', name: 'b' })).body.error).toEqual(denied);
  expect(await remove('/etc', 'hostname', 'file')).toMatchObject({ status: 'failed', message: 'The user deploy is not allowed to delete hostname.', canRetry: false });
  // Gone already is deleted.
  expect((await remove(folder, 'gone', 'file')).status).toBe('done');
});

test('delete takes a file, a link or a pipe, and never what a link points to', async () => {
  const folder = scene('single', 'mkdir target && echo kept > target/kept && echo kept > file && ln -s target to-folder && ln -s file to-file && ln -s nowhere dangling && mkfifo pipe && echo x > gone');
  for (const [name, kind] of [['to-folder', 'link'], ['to-file', 'link'], ['dangling', 'link'], ['pipe', 'other'], ['gone', 'file']] as const) expect(await remove(folder, name, kind)).toMatchObject({ status: 'done', done: 1, kind: 'delete', folder, name });
  expect(snapshot(folder)).toBe('. directory\n./file = kept\n./target directory\n./target/kept = kept');
});

test('delete does nothing when the item is no longer the kind of thing that was confirmed', async () => {
  const folder = scene('became', 'mkdir folder && echo x > folder/x && echo precious > file && ln -s folder link && mkfifo pipe');
  const before = snapshot(folder);
  const changed = [['folder', 'file'], ['folder', 'link'], ['file', 'folder'], ['file', 'link'], ['file', 'other'], ['link', 'folder'], ['link', 'file'], ['pipe', 'file']] as const;
  for (const [name, kind] of changed) {
    expect(await remove(folder, name, kind)).toMatchObject({ status: 'failed', message: `${name} changed since you chose it, so it was not deleted.`, canRetry: false });
  }
  expect(snapshot(folder)).toBe(before);
});

test('a folder is deleted with everything in it, and nothing that a link in it leads to', async () => {
  const outside = scene('outside', 'mkdir folder && echo kept > folder/kept && echo kept > file');
  const folder = scene('tree', `mkdir -p "tree x/deep/er" && cd "tree x" && ln -s ${outside}/folder to-folder && ln -s ${outside}/file to-file && ln -s .. up && ln -s / deep/root && ln -s ${outside} deep/er/out && mkfifo deep/pipe && seq 300 | xargs touch && touch .hidden`);
  for (const name of ODD) expect((await change('folder', { folder: `${folder}/tree x/deep`, name })).status).toBe(200);
  const items = Number(sh(`find '${folder}/tree x' | grep -c ^${folder}`));
  const before = snapshot(outside);
  expect(await remove(folder, 'tree x', 'folder')).toMatchObject({ status: 'done', done: items });
  expect(listed(folder)).toEqual([]);
  expect(snapshot(outside)).toBe(before);
});

test('what cannot be deleted stays, the rest goes, and the message says that items remain', async () => {
  const folder = scene('stuck', 'mkdir -p tree/a tree/kept tree/z && touch tree/a/1 tree/kept/theirs tree/z/2 tree/file');
  sh(`chown -R root ${folder}/tree/kept`);
  expect(await remove(folder, 'tree', 'folder')).toMatchObject({ status: 'failed', message: 'Some items in tree remain. The user deploy is not allowed to delete them.', done: 4 + 1, canRetry: false });
  expect(sh(`cd ${folder} && find . | sort`)).toBe('.\n./tree\n./tree/kept\n./tree/kept/theirs');
});

test('a delete can be cancelled, is the only job, and holds back new names', async () => {
  const proxy = await startProxy(sshd.port);
  await service.open({ ...sshd, port: proxy.port }, { id: 'far' });
  const folder = scene('cancelled', 'mkdir tree && cd tree && seq 3000 | xargs touch');
  // The same account saved a second time reaches the same files.
  await service.open({ ...sshd, port: proxy.port }, { id: 'twin' });
  // Held while most of the folder is still to be read.
  const held = proxy.hold('server', 20_000);
  const { body } = await service.post<{ transfer: string }>('/files/delete', { id: 'far', folder, name: 'tree', kind: 'folder' });
  await held;
  const busy = { code: 'BUSY' as const, message: 'Wait until the delete ends.' };
  expect((await change('rename', { folder, name: 'tree', newName: 'b' }, 'far')).body.error).toEqual(busy);
  expect((await change('folder', { folder, name: 'b' }, 'far')).body.error).toEqual(busy);
  expect((await change('file', { folder, name: 'b' }, 'far')).body.error).toEqual(busy);
  expect((await change('folder', { folder, name: 'b' }, 'twin')).body.error).toEqual(busy);
  expect((await change('file', { folder, name: 'b' }, 'twin')).body.error).toEqual(busy);
  expect((await change('delete', { folder, name: 'tree', kind: 'folder' })).body.error?.code).toBe('BUSY');
  await service.post('/transfer/cancel', { id: body.transfer });
  expect((await service.post<State>('/state', { directory: null })).body.transfer).toMatchObject({ status: 'failed', message: 'Deleting tree was cancelled, so some items in tree may remain.', canRetry: false });
  proxy.release();
  await Bun.sleep(1000);
  const left = listed(`${folder}/tree`).length;
  expect(left).toBeGreaterThan(1000);
  await Bun.sleep(500);
  expect(listed(`${folder}/tree`)).toHaveLength(left);

  // Disconnect ends it too, and says that items remain.
  const again = proxy.hold('server', 10_000);
  await service.post('/files/delete', { id: 'far', folder, name: 'tree', kind: 'folder' });
  await again;
  await service.post('/disconnect', { id: 'far' });
  expect(await ended()).toMatchObject({ status: 'failed', message: 'The connection to 127.0.0.1 was lost, so some items in tree may remain.', canRetry: false });
  proxy.release();
  expect(listed(`${folder}/tree`).length).toBeGreaterThan(0);
  proxy.stop();
}, 60_000);

/** A server with a folder `/x/tree/sub`, which lies about `sub` as told. */
async function startTree(sub: { mode: number; realPath: string; after?: string }) {
  const removed: string[] = [];
  const fake = await startFake((sftp) => {
    const { OK, EOF, NO_SUCH_FILE } = ssh2.utils.sftp.STATUS_CODE;
    const read = new Set<string>();
    const folders: Record<string, [string, number][]> = {
      // The last three could be sent by a server to reach outside the folder.
      '/x/tree': [['sub', 0o040755], ['gone', FILE], ['..', 0o040755], ['../x', FILE], ['a/b', FILE]],
      '/x/tree/sub': [['precious', FILE]],
    };
    /** Whether `sub` is lied about by now. */
    const isLie = (path: string) => path === '/x/tree/sub' && (!sub.after || removed.includes(sub.after));
    sftp.on('REALPATH', (id, path) => sftp.name(id, [{ filename: isLie(path) ? sub.realPath : path, longname: '', attrs: attributes(0o040755) }]));
    sftp.on('LSTAT', (id, path) => sftp.attrs(id, attributes(isLie(path) ? sub.mode : 0o040755)));
    sftp.on('OPENDIR', (id, path) => sftp.handle(id, Buffer.from(path)));
    sftp.on('READDIR', (id, handle) => {
      const path = handle.toString();
      if (read.has(path)) return sftp.status(id, EOF);
      read.add(path);
      sftp.name(id, (folders[path] ?? []).map(([filename, mode]) => ({ filename, longname: filename, attrs: attributes(mode) })));
    });
    sftp.on('CLOSE', (id) => sftp.status(id, OK));
    const take = (id: number, path: string) => {
      removed.push(path);
      sftp.status(id, path.endsWith('/gone') ? NO_SUCH_FILE : OK);
    };
    sftp.on('REMOVE', take);
    sftp.on('RMDIR', take);
  });
  return { ...fake, removed };
}

test('a folder that turns into a link while it is deleted stops the delete, before anything more goes', async () => {
  const link = { mode: 0o120777, realPath: '/x/tree/sub' };
  // A link in its place, a folder that is reached through a link, and a link that comes after it was emptied.
  const lies = [
    { lie: link, gone: ['/x/tree/gone'] },
    { lie: { mode: 0o040755, realPath: '/elsewhere' }, gone: ['/x/tree/gone'] },
    { lie: { ...link, after: '/x/tree/sub/precious' }, gone: ['/x/tree/gone', '/x/tree/sub/precious'] },
  ];
  for (const [index, { lie, gone }] of lies.entries()) {
    const fake = await startTree(lie);
    await service.open({ ...sshd, port: fake.port }, { id: `swapped-${index}` });
    expect(await remove('/x', 'tree', 'folder', `swapped-${index}`)).toMatchObject({ status: 'failed', message: '/x/tree/sub changed while it was deleted, so deleting stopped. Some items may remain.' });
    expect(fake.removed).toEqual(gone);
    fake.stop();
  }
});

test('what vanishes while a folder is deleted is no failure', async () => {
  const fake = await startTree({ mode: 0o040755, realPath: '/x/tree/sub' });
  await service.open({ ...sshd, port: fake.port }, { id: 'vanishing' });
  expect((await remove('/x', 'tree', 'folder', 'vanishing')).status).toBe('done');
  expect(fake.removed).toEqual(['/x/tree/gone', '/x/tree/sub/precious', '/x/tree/sub', '/x/tree']);
  fake.stop();
});
