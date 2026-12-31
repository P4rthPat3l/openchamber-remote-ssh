import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, fill, firstFiles, open, pickFromMenu, press, row, screen, setup, show, tab, test, toasts, trust } from './fixtures.ts';

const bar = (page: Page) => page.getByTestId('transfer-bar');
const picker = (page: Page) => page.getByTestId('files-upload-button-input');
const file = (name: string, text = name) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });

async function run(page: Page, command: string) {
  await tab(page, 'terminal').click();
  await page.keyboard.type(`${command}; echo done-$((40+2))`);
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('done-42');
  await page.keyboard.type('clear');
  await page.keyboard.press('Enter');
  await expect(screen(page)).not.toContainText('done-42');
  await tab(page, 'files').click();
}

/** Opens a server on an empty folder of its own. */
async function openEmpty(page: Page, name: string) {
  await open(page, name);
  await firstFiles(page);
  await run(page, 'rm -rf /tmp/up; mkdir /tmp/up');
  await show(page, '/tmp/up');
  await expect(page.getByTestId('files-empty')).toContainText('Drop files here, or choose them.');
}

/** Holds back the parts, so an upload stays running until the answer is called. */
async function holdParts(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/service/upload/part*', async (route) => {
    await released;
    await route.continue();
  });
  return () => release();
}

/** What a drag from the system's file manager does, with real files and folders. */
async function drop(page: Page, paths: string[]) {
  const box = await page.getByTestId('files-list').boundingBox();
  if (!box) throw new Error('there is no list');
  const session = await page.context().newCDPSession(page);
  const event = { x: box.x + box.width / 2, y: box.y + box.height / 2, data: { items: [], files: paths, dragOperationsMask: 1 } };
  for (const type of ['dragEnter', 'dragOver'] as const) await session.send('Input.dispatchDragEvent', { type, ...event });
  await expect(page.getByTestId('files-list')).toHaveAttribute('data-dropping', 'true');
  await session.send('Input.dispatchDragEvent', { type: 'drop', ...event });
}

/** A folder on the computer that runs OpenChamber, which is the tests' own home for the service. */
async function localFolder(page: Page, name: string) {
  const { home } = await setup(page);
  const folder = join(home, name);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  return folder;
}

test('two chosen files are uploaded, and the list shows them', async ({ page }) => {
  await openEmpty(page, 'chosen');
  const chooser = page.waitForEvent('filechooser');
  await press(page, 'files-empty-upload-button');
  await (await chooser).setFiles([file('one.txt'), file('two.txt')]);
  await expect(bar(page)).toContainText('Uploaded 2 files');
  await expect(bar(page)).toContainText('to /tmp/up on chosen');
  await expect(row(page, 'one.txt')).toContainText('7 B');
  await expect(row(page, 'two.txt')).toBeVisible();
  await page.getByTestId('transfer-bar-dismiss-button').click();
  await expect(bar(page)).toBeHidden();
  await picker(page).setInputFiles([file('three.txt')]);
  await expect(bar(page)).toContainText('Uploaded three.txt');
  await expect(row(page, 'three.txt')).toBeVisible();
});

test('dropped files are uploaded, and a dropped folder is refused', async ({ page }) => {
  const folder = await localFolder(page, 'dragged');
  writeFileSync(join(folder, 'dropped.txt'), 'dropped');
  mkdirSync(join(folder, 'a folder'));
  await openEmpty(page, 'drop');
  await drop(page, [join(folder, 'a folder'), join(folder, 'dropped.txt')]);
  await expect.poll(() => toasts(page)).toEqual(['Folders cannot be uploaded yet.']);
  await expect(bar(page)).toBeHidden();
  await expect(page.getByTestId('files-list')).toHaveAttribute('data-dropping', 'false');
  await drop(page, [join(folder, 'dropped.txt')]);
  await expect(bar(page)).toContainText('Uploaded dropped.txt');
  await expect(row(page, 'dropped.txt')).toContainText('7 B');
});

test('replacing is asked once for all names, and Cancel uploads nothing', async ({ page }) => {
  await openEmpty(page, 'replace');
  await picker(page).setInputFiles([file('compose.yml', 'old')]);
  await expect(row(page, 'compose.yml')).toBeVisible();
  await page.getByTestId('transfer-bar-dismiss-button').click();

  await picker(page).setInputFiles([file('compose.yml', 'newer'), file('extra.txt')]);
  await expect(page.getByTestId('files-replace')).toContainText('Replace compose.yml?');
  await expect(page.getByTestId('files-replace')).toContainText('/tmp/up already has a file with this name. Its content on the server will be lost.');
  await press(page, 'files-replace-cancel-button');
  await expect(bar(page)).toBeHidden();
  await page.getByTestId('files-refresh-button').click();
  await expect(row(page, 'compose.yml')).toContainText('3 B');
  await expect(row(page, 'extra.txt')).toBeHidden();

  await picker(page).setInputFiles([file('compose.yml', 'newer')]);
  await press(page, 'files-replace-confirm-button');
  await expect(row(page, 'compose.yml')).toContainText('5 B');

  const names = Array.from({ length: 15 }, (_, index) => `f${index}`);
  await picker(page).setInputFiles(names.map((name) => file(name)));
  await expect(bar(page)).toContainText('Uploaded 15 files');
  await picker(page).setInputFiles(names.map((name) => file(name)));
  await expect(page.getByTestId('files-replace')).toContainText('Replace 15 files?');
  await expect(page.getByTestId('files-replace').locator('li')).toHaveCount(11);
  await expect(page.getByTestId('files-replace')).toContainText('and 5 more');
  await expect(page.getByTestId('files-replace')).toContainText('Files not listed are uploaded as new.');
});

test('a running upload shows on every screen and window, holds the other buttons and can be cancelled', async ({ page, context }) => {
  await openEmpty(page, 'running');
  await picker(page).setInputFiles([file('kept.txt')]);
  await expect(row(page, 'kept.txt')).toBeVisible();
  await holdParts(page);
  await picker(page).setInputFiles([file('release.zip'), file('second.zip')]);
  await expect(bar(page)).toContainText('Uploading 1 of 2: release.zip');
  await expect(bar(page)).toContainText('0 of 21 B');
  await expect(page.getByTestId('files-upload-button')).toBeDisabled();
  await expect(page.getByTestId('files-upload-button')).toHaveAttribute('title', 'Wait until the upload ends.');
  await row(page, 'kept.txt').hover();
  await expect(page.getByTestId('files-row-download-button-0')).toBeDisabled();
  await page.getByTestId('files-row-menu-button-0').click();
  await expect(page.getByTestId('files-menu-download-button')).toBeDisabled();
  await page.keyboard.press('Escape');

  await tab(page, 'terminal').click();
  await expect(bar(page)).toBeVisible();
  // The bar has its own room, and covers nothing of the terminal.
  const terminal = await page.getByTestId('terminal').boundingBox();
  const box = await bar(page).boundingBox();
  expect((terminal?.y ?? 0) + (terminal?.height ?? 0)).toBeLessThanOrEqual(box?.y ?? 0);

  const other = await context.newPage();
  await other.goto('/');
  await expect(bar(other)).toContainText('Uploading 1 of 2: release.zip');

  await page.getByTestId('server-back-button').click();
  await expect(bar(page)).toContainText('release.zip');
  await page.getByTestId('transfer-bar-cancel-button').click();
  await expect(bar(page)).toBeHidden();
  await expect(bar(other)).toBeHidden();
  await other.close();
});

test('Disconnect asks while a file of that server is moved, and Try again follows a failure', async ({ page }) => {
  await openEmpty(page, 'busy');
  const { port, keyPath } = await setup(page);
  const release = await holdParts(page);
  await picker(page).setInputFiles([file('release.zip')]);
  await expect(bar(page)).toContainText('Uploading release.zip');

  // Another server's menu does not ask.
  await page.getByTestId('server-back-button').click();
  await page.getByTestId('servers-all-add-button').click();
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'other' });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
  await pickFromMenu(page, 'disconnect');
  await expect(page.getByTestId('server-disconnect')).toBeHidden();
  await expect(page.getByTestId('server-status')).toHaveText('Not connected');

  await page.getByTestId('server-back-button').click();
  await page.getByText('busy', { exact: true }).click();
  await pickFromMenu(page, 'disconnect');
  await expect(page.getByTestId('server-disconnect')).toContainText('Stop the upload?');
  await expect(page.getByTestId('server-disconnect')).toContainText('release.zip');
  await press(page, 'server-disconnect-cancel-button');
  await expect(bar(page)).toContainText('Uploading release.zip');
  await pickFromMenu(page, 'remove');
  await expect(page.getByTestId('server-remove')).toContainText('The upload of release.zip stops.');
  await press(page, 'server-remove-cancel-button');
  await pickFromMenu(page, 'disconnect');
  await press(page, 'server-disconnect-confirm-button');
  await expect(bar(page)).toContainText('The connection to 127.0.0.1 was lost, so release.zip was not uploaded.');
  release();
  // The rest of the file still arrives, so nothing has to be chosen again.
  await expect(page.getByTestId('transfer-bar-retry-button')).toBeVisible();
  await press(page, 'transfer-bar-retry-button');
  await expect.poll(() => toasts(page)).toEqual(['Connect to busy first.']);
  await press(page, 'server-connect-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await press(page, 'transfer-bar-retry-button');
  await expect(bar(page)).toContainText('Uploaded release.zip');
});

test('a failed upload says why, and Try again needs no file', async ({ page }) => {
  await openEmpty(page, 'retry');
  await run(page, 'mkdir /tmp/up/inner');
  await show(page, '/tmp/up/inner');
  await run(page, 'rmdir /tmp/up/inner');
  await picker(page).setInputFiles([file('a.txt')]);
  await expect(bar(page)).toContainText('The folder /tmp/up/inner is gone on 127.0.0.1, so a.txt was not uploaded.');
  await run(page, 'mkdir /tmp/up/inner');
  await press(page, 'transfer-bar-retry-button');
  await expect(bar(page)).toContainText('Uploaded a.txt');
  await expect(row(page, 'a.txt')).toBeVisible();
});

test('download into a chosen folder, which is remembered, and replace only after a question', async ({ page }) => {
  const downloads = await localFolder(page, 'Downloads');
  mkdirSync(join(downloads, 'work/deeper'), { recursive: true });
  await openEmpty(page, 'download');
  await run(page, 'printf remote > /tmp/up/compose.yml');
  await page.getByTestId('files-refresh-button').click();

  await row(page, 'compose.yml').hover();
  await page.getByTestId('files-row-download-button-0').click();
  const dialog = page.getByTestId('save');
  await expect(dialog).toContainText('Save compose.yml');
  await expect(dialog).toContainText('Choose a folder on the computer that runs OpenChamber.');
  // There is no open folder, so there is no shortcut to it.
  await expect(page.getByTestId('save-project-button')).toBeHidden();
  await press(page, 'save-downloads-button');
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads');
  await page.getByTestId('save-folder-0').click();
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads/work');
  await page.getByTestId('save-folder-0').click();
  await page.getByTestId('save-up-button').click();
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads/work');
  await press(page, 'save-confirm-button');
  await expect(bar(page)).toContainText('Saved compose.yml');
  await expect(bar(page)).toContainText('~/Downloads/work');
  expect(readFileSync(join(downloads, 'work/compose.yml'), 'utf8')).toBe('remote');

  // From the reader, and with the keyboard's menu.
  writeFileSync(join(downloads, 'work/compose.yml'), 'mine');
  await row(page, 'compose.yml').click();
  await page.getByTestId('file-download-button').click();
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads/work');
  await press(page, 'save-confirm-button');
  await expect(page.getByTestId('save-replace')).toContainText('Replace compose.yml?');
  await expect(page.getByTestId('save-replace')).toContainText('on this computer already has a file with this name. Its content will be lost.');
  await press(page, 'save-replace-cancel-button');
  await press(page, 'save-cancel-button');
  expect(readFileSync(join(downloads, 'work/compose.yml'), 'utf8')).toBe('mine');
  await page.getByTestId('file-back-button').click();
  await row(page, 'compose.yml').press('Shift+F10');
  await page.getByTestId('files-menu-download-button').click();
  await press(page, 'save-confirm-button');
  await press(page, 'save-replace-confirm-button');
  await expect(page.getByTestId('save-replace')).toBeHidden();
  await expect(bar(page)).toContainText('Saved compose.yml');
  await expect.poll(() => readFileSync(join(downloads, 'work/compose.yml'), 'utf8')).toBe('remote');
  expect(readdirSync(join(downloads, 'work')).toSorted()).toEqual(['compose.yml', 'deeper']);
});

test('the project folder has a shortcut, and a row menu reads, copies and opens', async ({ page }) => {
  await openEmpty(page, 'menus');
  await run(page, 'mkdir /tmp/up/sub; printf hello > /tmp/up/a.txt');
  await page.getByTestId('files-refresh-button').click();
  await row(page, 'a.txt').click({ button: 'right' });
  await page.getByTestId('files-menu-copy-button').click();
  expect(await page.evaluate(() => window.harness.clipboard)).toEqual(['/tmp/up/a.txt']);
  await row(page, 'a.txt').click({ button: 'right' });
  await page.getByTestId('files-menu-edit-button').click();
  await expect(page.getByTestId('file-editor-input')).toHaveValue('hello');
  await page.getByTestId('file-back-button').click();

  // The focused row's buttons are reached with Tab.
  await page.getByTestId('files-row-0').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('files-row-download-button-1')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('files-row-menu-button-1')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('files-row-0')).toBeFocused();

  await row(page, 'sub').click({ button: 'right' });
  await expect(page.getByTestId('files-menu-download-button')).toBeHidden();
  await page.getByTestId('files-menu-open-button').click();
  await expect(page.getByTestId('files-empty')).toBeVisible();

  await page.goto(`/?dir=${encodeURIComponent(process.cwd())}`);
  await page.getByText('menus', { exact: true }).click();
  await tab(page, 'files').click();
  await show(page, '/tmp/up');
  await row(page, 'a.txt').hover();
  await page.getByTestId('files-row-download-button-1').click();
  await press(page, 'save-project-button');
  await expect(page.getByTestId('save-folder')).toHaveAttribute('title', process.cwd());
  await press(page, 'save-cancel-button');
});

test('a folder that is opened while the question is on its way does not get the replacing', async ({ page }) => {
  const downloads = await localFolder(page, 'Downloads');
  mkdirSync(join(downloads, 'other'));
  for (const folder of [downloads, join(downloads, 'other')]) writeFileSync(join(folder, 'notes.txt'), 'mine');
  await openEmpty(page, 'moved');
  await run(page, 'printf remote > /tmp/up/notes.txt');
  await page.getByTestId('files-refresh-button').click();
  await row(page, 'notes.txt').hover();
  await page.getByTestId('files-row-download-button-0').click();
  await press(page, 'save-downloads-button');
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads');

  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/service/download/start', async (route) => {
    await released;
    await route.continue();
  });
  await press(page, 'save-confirm-button');
  await page.getByTestId('save-folder-0').click();
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads/other');
  release();
  await press(page, 'save-replace-confirm-button');
  await expect(bar(page)).toContainText('Saved notes.txt');
  expect(readFileSync(join(downloads, 'notes.txt'), 'utf8')).toBe('remote');
  expect(readFileSync(join(downloads, 'other/notes.txt'), 'utf8')).toBe('mine');
});

test('more files than one request can name are refused in plain words', async ({ page }) => {
  await openEmpty(page, 'many');
  await picker(page).setInputFiles(Array.from({ length: 1500 }, (_, index) => file(`file-${index}.txt`, '')));
  await expect.poll(() => toasts(page)).toEqual(['Too many files at once. Upload fewer at a time.']);
  await expect(bar(page)).toBeHidden();
});

/** As another window would do it. */
async function call(page: Page, route: string, data: object) {
  const { body } = await (await page.request.post(`/service/${route}`, { data })).json();
  return JSON.parse(body);
}

test('an open menu knows of an upload started since, and the question goes when the upload does', async ({ page }) => {
  await openEmpty(page, 'stale');
  const id: string = (await call(page, 'state', { directory: null })).servers[0].id;
  await page.getByTestId('server-menu-button').click();
  const { transfer } = await call(page, 'upload/start', { id, folder: '/tmp/up', files: [{ name: 'late.zip', size: 4 }], replace: [] });
  await expect(bar(page)).toContainText('Uploading late.zip');
  await page.getByTestId('server-menu-disconnect-button').click();
  await expect(page.getByTestId('server-disconnect')).toContainText('Stop the upload?');
  await call(page, 'transfer/cancel', { id: transfer });
  await expect(page.getByTestId('server-disconnect')).toBeHidden();
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
});

test('an upload that ends while the folder is loading still shows in the list', async ({ page }) => {
  await openEmpty(page, 'missed');
  const id: string = (await call(page, 'state', { directory: null })).servers[0].id;
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  let isHeld = false;
  // The first answer is made before the upload, and arrives after it.
  await page.route('**/service/files/list', async (route) => {
    if (isHeld) return route.continue();
    isHeld = true;
    const response = await route.fetch();
    await released;
    await route.fulfill({ response });
  });
  await page.getByTestId('files-refresh-button').click();
  await expect.poll(() => isHeld).toBe(true);
  await call(page, 'upload/start', { id, folder: '/tmp/up', files: [{ name: 'new.txt', size: 0 }], replace: [] });
  await expect(bar(page)).toContainText('Uploaded new.txt');
  release();
  await expect(row(page, 'new.txt')).toBeVisible();
});

test('a folder can be added while choosing where to save', async ({ page }) => {
  const downloads = await localFolder(page, 'Downloads');
  writeFileSync(join(downloads, 'taken'), '');
  await openEmpty(page, 'newlocal');
  await run(page, 'printf remote > /tmp/up/a.txt');
  await page.getByTestId('files-refresh-button').click();
  await row(page, 'a.txt').hover();
  await page.getByTestId('files-row-download-button-0').click();
  await press(page, 'save-downloads-button');
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads');

  await page.getByTestId('save-new-folder-button').click();
  await expect(page.getByTestId('save-new-folder')).toContainText('In ~/Downloads on the computer that runs OpenChamber.');
  const name = page.getByTestId('save-new-folder-name-input');
  await name.fill('taken');
  await name.press('Enter');
  await expect(page.getByTestId('save-new-folder-error')).toHaveText('taken already exists here. Choose another name.');
  await name.press('Escape');
  await expect(page.getByTestId('save')).toBeVisible();
  await page.getByTestId('save-new-folder-button').click();
  await name.fill('releases');
  await name.press('Enter');
  await expect(page.getByTestId('save-folder')).toHaveText('~/Downloads/releases');
  await press(page, 'save-confirm-button');
  await expect(bar(page)).toContainText('Saved a.txt');
  expect(readFileSync(join(downloads, 'releases/a.txt'), 'utf8')).toBe('remote');
});

