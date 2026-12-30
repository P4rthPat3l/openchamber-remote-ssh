import type { Page } from '@playwright/test';
import { expect, firstFiles, open, path, pickFromMenu, press, row, screen, show, tab, test, toasts } from './fixtures.ts';

const scrolled = (page: Page) => page.getByTestId('files-list').evaluate((list) => list.scrollTop);

/** Opens a server and its Files tab on the fixtures of the test server. */
async function openFiles(page: Page, name: string) {
  await open(page, name);
  await firstFiles(page);
  await show(page, '/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();
}

test('go into a folder and up by mouse and by keyboard, and type a path', async ({ page }) => {
  await openFiles(page, 'walk');
  await expect(row(page, 'notes.txt')).toContainText('28 B');
  await expect(row(page, 'exact.txt')).toContainText('1.0 MB');
  await expect(row(page, 'folder-link')).toHaveAttribute('title', 'folder-link\nLink');
  await row(page, 'sub').click();
  await expect(path(page)).toHaveValue('/srv/files/sub');
  await expect(row(page, 'inside.txt')).toBeVisible();
  // A path that was typed and not opened gives way to the folder that is.
  await path(page).fill('/unfinished');
  await page.getByTestId('files-up-button').click();
  await expect(path(page)).toHaveValue('/srv/files');

  // Folders come first: Beta, empty, folder-link.
  await page.getByTestId('files-row-0').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('files-row-2')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(path(page)).toHaveValue('/srv/files/sub');
  // The focus goes on in the new folder.
  await expect(page.getByTestId('files-row-0')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('files-empty')).toContainText('This folder is empty');
  await expect(path(page)).toBeFocused();
  await page.getByTestId('files-up-button').focus();
  await page.keyboard.press('Enter');
  await expect(path(page)).toHaveValue('/srv/files/sub');
  await expect(page.getByTestId('files-up-button')).toBeFocused();

  await path(page).fill('/nowhere typed');
  await path(page).press('Escape');
  await expect(path(page)).toHaveValue('/srv/files/sub');
  await show(page, '/');
  await expect(page.getByTestId('files-up-button')).toBeDisabled();
  await show(page, '/srv/many');
  await expect(page.getByTestId('files-more')).toHaveText('1 more item is not shown.');
});

test('Refresh shows what changed on the server', async ({ page }) => {
  await open(page, 'refresh');
  await page.keyboard.type('rm -rf /tmp/fresh; mkdir /tmp/fresh');
  await page.keyboard.press('Enter');
  await firstFiles(page);
  await show(page, '/tmp/fresh');
  await expect(page.getByTestId('files-empty')).toBeVisible();
  await tab(page, 'terminal').click();
  await page.keyboard.type('touch /tmp/fresh/new; echo made-$((1+1))');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('made-2');
  await tab(page, 'files').click();
  await page.getByTestId('files-refresh-button').click();
  await expect(row(page, 'new')).toBeVisible();
});

test('a missing folder and a denied one say so, and lead back up', async ({ page }) => {
  await openFiles(page, 'errors');
  await path(page).fill('/srv/files/gone');
  await path(page).press('Enter');
  await expect(page.getByTestId('files-error')).toContainText('Cannot open this folder');
  await expect(page.getByTestId('files-error')).toContainText('There is no folder at /srv/files/gone.');
  await expect(path(page)).toHaveValue('/srv/files/gone');
  await press(page, 'files-error-retry-button');
  await expect(page.getByTestId('files-error')).toBeVisible();
  await press(page, 'files-error-up-button');
  await expect(row(page, 'notes.txt')).toBeVisible();

  await row(page, 'locked').click();
  await expect(page.getByTestId('files-error')).toContainText('The user deploy is not allowed to read it.');
  await page.getByTestId('files-up-button').click();
  await expect(path(page)).toHaveValue('/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();

  await show(page, '/etc');
  await row(page, 'shadow').click();
  await expect(page.getByTestId('file-error')).toContainText('Cannot open this file');
  await expect(page.getByTestId('file-error')).toContainText('The user deploy is not allowed to read it.');
});

test('the list stays while another loads, and a late answer is dropped', async ({ page }) => {
  await openFiles(page, 'late');
  let release = () => {};
  await page.route('**/service/files/list', async (route) => {
    if (route.request().postData()?.includes('/srv/files/sub')) await new Promise<void>((resolve) => (release = resolve));
    await route.continue();
  });
  await row(page, 'sub').click();
  await expect(row(page, 'notes.txt')).toBeVisible();
  await path(page).fill('/srv/files/empty');
  await path(page).press('Enter');
  await expect(page.getByTestId('files-empty')).toBeVisible();
  const late = page.waitForResponse((response) => response.request().postData()?.includes('/srv/files/sub') === true);
  release();
  await (await late).finished();
  // Time for the panel to have drawn it.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(page.getByTestId('files-empty')).toBeVisible();
  await expect(path(page)).toHaveValue('/srv/files/empty');
});

test('open a text file ready to edit and come back to the same place', async ({ page }) => {
  await page.setViewportSize({ width: 392, height: 420 });
  await openFiles(page, 'reader');
  await row(page, 'long.log').scrollIntoViewIfNeeded();
  const before = await scrolled(page);
  expect(before).toBeGreaterThan(0);
  await row(page, 'long.log').click();
  await expect(page.getByTestId('file-status')).toHaveText('Saved');
  await expect(page.getByTestId('file-reader')).toContainText('/srv/files');
  const editor = page.getByTestId('file-editor-input');
  await expect(editor).toHaveValue(/entry 1\nentry 2\n[\s\S]*entry 400/);
  await expect(page.locator('.file-numbers')).toHaveText(/^1\n2\n[\s\S]*\n400$/);
  // Line numbers stand beside the text, never in it.
  expect(await editor.inputValue()).not.toMatch(/^1$/m);
  await expect(page.getByTestId('file-back-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('file-reader')).toBeHidden();
  await expect(row(page, 'long.log')).toBeFocused();
  expect(await scrolled(page)).toBe(before);
});

test('a binary file and a large one show their size instead', async ({ page }) => {
  await openFiles(page, 'kinds');
  await row(page, 'archive.bin').click();
  await expect(page.getByTestId('file-binary')).toContainText('This is not a text file');
  await expect(page.getByTestId('file-binary')).toContainText('4 B');
  await page.getByTestId('file-back-button').click();
  await row(page, 'over.txt').click();
  await expect(page.getByTestId('file-large')).toContainText('too large to show here');
  await expect(page.getByTestId('file-large')).toContainText('Files up to 1 MB open here.');
  await page.getByTestId('file-back-button').click();
  // Neither a pipe nor a link to nothing opens.
  await row(page, 'pipe').click({ force: true });
  await row(page, 'dangling').click({ force: true });
  await expect(page.getByTestId('file-reader')).toBeHidden();
  expect(await toasts(page)).toEqual([]);
});

test('switching tabs keeps the list, the output and the size of the terminal', async ({ page }) => {
  await open(page, 'tabs');
  // The size first, so it is there once the line after it is.
  await page.keyboard.type('stty size; echo kept-$((1+1))');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('kept-2');
  const size = /\n(\d+ \d+)\s*\n/.exec(await screen(page).innerText())?.[1];
  expect(size).toBeDefined();
  await firstFiles(page);
  await show(page, '/srv/files');
  await expect(screen(page)).toBeHidden();
  // Long enough for a resize to be sent.
  await page.waitForTimeout(300);
  await tab(page, 'terminal').click();
  await expect(screen(page)).toContainText('kept-2');
  // The terminal has the focus again.
  await page.keyboard.type('clear; stty size; echo typed-$((2+2))');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('typed-4');
  await expect(screen(page)).toContainText(size ?? '');
  // By keyboard: the arrows move between the tabs, and Enter shows one.
  await page.keyboard.press('Control+Shift+ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'files')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tab(page, 'files')).toHaveAttribute('aria-selected', 'true');
  await expect(path(page)).toHaveValue('/srv/files');
});

test("a row's Files button opens the server on its files", async ({ page }) => {
  await open(page, 'rowed');
  await pickFromMenu(page, 'disconnect');
  await page.getByTestId('server-back-button').click();
  await page.locator('.server-row').hover();
  await page.getByRole('button', { name: 'Open files' }).click();
  await expect(tab(page, 'files')).toHaveAttribute('aria-selected', 'true');
  await expect(path(page)).toHaveValue('/home/deploy');
  await expect(screen(page)).toBeHidden();
  // Pressing the row opens the terminal.
  await page.getByTestId('server-back-button').click();
  await page.getByText('rowed', { exact: true }).click();
  await expect(tab(page, 'terminal')).toHaveAttribute('aria-selected', 'true');
  await expect(screen(page)).toBeVisible();
});

test('an ended session keeps the list, and Reconnect reads it again', async ({ page }) => {
  await open(page, 'ending');
  await firstFiles(page);
  await show(page, '/srv/files');
  await tab(page, 'terminal').click();
  await page.keyboard.type('exit');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-ended')).toContainText('Session ended');
  await tab(page, 'files').click();
  await expect(row(page, 'notes.txt')).toBeVisible();
  // Nothing opens, and nothing is lost.
  await row(page, 'sub').click();
  await row(page, 'notes.txt').click();
  await page.getByTestId('files-refresh-button').click();
  await expect(page.getByTestId('file-reader')).toBeHidden();
  await expect(path(page)).toHaveValue('/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();
  await expect(page.getByTestId('files-error')).toBeHidden();
  await press(page, 'server-reconnect-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(tab(page, 'files')).toHaveAttribute('aria-selected', 'true');
  await expect(path(page)).toHaveValue('/srv/files');
  await row(page, 'sub').click();
  await expect(row(page, 'inside.txt')).toBeVisible();
  expect(await toasts(page)).toEqual([]);
});

test('Files opened for the first time after the session ended says that it is not connected', async ({ page }) => {
  await open(page, 'late-files');
  await page.keyboard.type('exit');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-ended')).toBeVisible();
  await tab(page, 'files').click();
  await expect(page.getByTestId('files-not-connected')).toContainText('Connect again to see the files.');
  await press(page, 'server-reconnect-button');
  await expect(path(page)).toHaveValue('/home/deploy');
});

test('a folder that arrives while a file is open does not move the list behind it', async ({ page }) => {
  await openFiles(page, 'behind');
  let release = () => {};
  await page.route('**/service/files/list', async (route) => {
    await new Promise<void>((resolve) => (release = resolve));
    await route.continue();
  });
  await row(page, 'sub').click();
  await row(page, 'notes.txt').click();
  await expect(page.getByTestId('file-editor-input')).toHaveValue(/first line/);
  const late = page.waitForResponse('**/service/files/list');
  release();
  await (await late).finished();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.getByTestId('file-back-button').click();
  await expect(row(page, 'notes.txt')).toBeFocused();
  await expect(path(page)).toHaveValue('/srv/files');
});

test('the list is one stop for Tab, and says what each row is', async ({ page }) => {
  await openFiles(page, 'stops');
  const filter = page.getByTestId('files-filter-input');
  await page.getByTestId('files-upload-button').focus();
  await page.keyboard.press('Tab');
  await expect(filter).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('files-row-0')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+Tab');
  await expect(filter).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByTestId('files-upload-button')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('files-row-1')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Folder sub' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Link to a folder folder-link' })).toBeVisible();
});

/** Opens a server on a folder of its own, with a folder, two files and a link to the folder. */
async function openScene(page: Page, name: string) {
  await open(page, name);
  await page.keyboard.type(`rm -rf /tmp/scene; mkdir -p /tmp/scene/dir/deep; cd /tmp/scene; touch dir/deep/a b.txt c; ln -s dir link; echo made-$((1+1))`);
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('made-2');
  await firstFiles(page);
  await show(page, '/tmp/scene');
  await expect(row(page, 'b.txt')).toBeVisible();
}

const bar = (page: Page) => page.getByTestId('transfer-bar');
/** The row menu, by right click. */
async function pick(page: Page, name: string, item: 'rename' | 'delete') {
  await row(page, name).click({ button: 'right' });
  await page.getByTestId(`files-menu-${item}-button`).click();
}

test('rename and new folder refuse a taken name under the field, and take another', async ({ page }) => {
  await openScene(page, 'names');
  await pick(page, 'b.txt', 'rename');
  const field = page.getByTestId('files-rename-name-input');
  await expect(page.getByTestId('files-rename')).toContainText('Rename b.txt');
  await expect(page.getByTestId('files-rename')).toContainText('In /tmp/scene on names.');
  await expect(page.getByTestId('files-rename')).toContainText('New name');
  await expect(field).toBeFocused();
  expect(await field.evaluate((input: HTMLInputElement) => input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0))).toBe('b');
  await field.fill('c');
  await field.press('Enter');
  await expect(page.getByTestId('files-rename-error')).toHaveText('c already exists here. Choose another name.');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await field.fill('a/b');
  await expect(page.getByTestId('files-rename-error')).toBeHidden();
  await press(page, 'files-rename-confirm-button');
  await expect(page.getByTestId('files-rename-error')).toHaveText('A name cannot be empty, . or .., or hold /.');
  await field.press('Escape');
  await expect(page.getByTestId('files-rename')).toBeHidden();
  await expect(row(page, 'b.txt')).toBeVisible();

  // F2 renames, and all of a folder's name is selected.
  await row(page, 'dir').press('F2');
  expect(await field.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd])).toEqual([0, 3]);
  await field.fill('folder two');
  await field.press('Enter');
  await expect(row(page, 'folder two')).toBeFocused();
  await expect(row(page, 'dir')).toBeHidden();

  await page.getByTestId('files-new-folder-button').click();
  await expect(page.getByTestId('files-new-folder')).toContainText('New folder');
  const name = page.getByTestId('files-new-folder-name-input');
  await name.press('Enter');
  await expect(page.getByTestId('files-new-folder-error')).toHaveText('A name cannot be empty, . or .., or hold /.');
  await name.fill('c');
  await press(page, 'files-new-folder-confirm-button');
  await expect(page.getByTestId('files-new-folder-error')).toHaveText('c already exists here. Choose another name.');
  await name.fill('new one');
  await name.press('Enter');
  await expect(row(page, 'new one')).toBeFocused();
  await expect(page.getByTestId('files-new-folder')).toBeHidden();
  expect(await toasts(page)).toEqual([]);
});

test('new file makes an empty file, and refuses an empty or taken name', async ({ page }) => {
  await openScene(page, 'newfile');
  await page.getByTestId('files-new-file-button').click();
  const dialog = page.getByTestId('files-new-file');
  await expect(dialog).toContainText('New file');
  await expect(dialog).toContainText('In /tmp/scene on newfile.');
  const name = page.getByTestId('files-new-file-name-input');
  await expect(name).toBeFocused();
  await name.press('Enter');
  await expect(page.getByTestId('files-new-file-error')).toHaveText('A name cannot be empty, . or .., or hold /.');
  await name.fill('b.txt');
  await press(page, 'files-new-file-confirm-button');
  await expect(page.getByTestId('files-new-file-error')).toHaveText('b.txt already exists here. Choose another name.');
  await name.fill('fresh.txt');
  await name.press('Enter');
  await expect(row(page, 'fresh.txt')).toBeFocused();
  await expect(row(page, 'fresh.txt')).toContainText('0 B');
  await expect(page.getByTestId('files-new-file')).toBeHidden();
  expect(await toasts(page)).toEqual([]);
});

test('the file filter narrows rows, says when nothing matches and clears on folder change or Escape', async ({ page }) => {
  await openScene(page, 'filter');
  const filter = page.getByTestId('files-filter-input');
  await expect(filter).toBeVisible();
  await filter.fill('B');
  await expect(page.getByTestId('files-list').locator('.file-row')).toHaveCount(1);
  await expect(row(page, 'b.txt')).toBeVisible();
  await expect(row(page, 'dir')).toBeHidden();
  await filter.fill('nothing');
  await expect(page.getByTestId('files-no-matches')).toContainText('No matches');
  await expect(page.getByTestId('files-list').locator('.file-row')).toHaveCount(0);
  await page.getByTestId('files-filter-clear-button').click();
  await expect(filter).toHaveValue('');
  await expect(row(page, 'dir')).toBeVisible();
  await filter.fill('link');
  await filter.press('Escape');
  await expect(filter).toHaveValue('');
  await expect(row(page, 'b.txt')).toBeVisible();
  await filter.fill('dir');
  await row(page, 'dir').click();
  await expect(page.getByTestId('files-path-input')).toHaveValue('/tmp/scene/dir');
  await expect(filter).toHaveValue('');
  expect(await toasts(page)).toEqual([]);
});

test('Alt+N opens New file and Alt+Shift+N opens New folder, but not while typing', async ({ page }) => {
  await openScene(page, 'shortcut');
  await page.getByTestId('files-row-0').focus();
  await page.keyboard.press('Alt+n');
  await expect(page.getByTestId('files-new-file')).toBeVisible();
  await expect(page.getByTestId('files-new-file-name-input')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('files-new-file')).toBeHidden();
  await page.getByTestId('files-row-0').focus();
  await page.keyboard.press('Alt+Shift+N');
  await expect(page.getByTestId('files-new-folder')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('files-new-folder')).toBeHidden();
  const filter = page.getByTestId('files-filter-input');
  await filter.fill('b');
  await filter.press('Alt+n');
  await expect(page.getByTestId('files-new-file')).toBeHidden();
  expect(await toasts(page)).toEqual([]);
});

test('delete asks first, says what goes, and takes only what was named', async ({ page }) => {
  await openScene(page, 'gone');
  await pick(page, 'link', 'delete');
  const dialog = page.getByTestId('files-delete');
  await expect(dialog).toContainText('Delete link?');
  await expect(dialog).toContainText('Only the link is deleted from gone. What it points to stays. This cannot be undone.');
  await press(page, 'files-delete-confirm-button');
  await expect(bar(page)).toContainText('Deleted link');
  await expect(bar(page)).toContainText('from /tmp/scene on gone');
  await expect(row(page, 'link')).toBeHidden();

  await row(page, 'dir').hover();
  await page.getByTestId('files-row-menu-button-0').click();
  await page.getByTestId('files-menu-delete-button').click();
  await expect(dialog).toContainText('Delete the folder dir?');
  await expect(dialog).toContainText('The folder and everything in it are deleted from gone. This cannot be undone.');
  await press(page, 'files-delete-cancel-button');
  await expect(row(page, 'dir')).toBeVisible();

  await row(page, 'c').press('Delete');
  await expect(dialog).toContainText('It is deleted from gone. This cannot be undone.');
  await page.keyboard.press('Escape');
  await expect(row(page, 'c')).toBeFocused();
  await page.keyboard.press('Delete');
  await press(page, 'files-delete-confirm-button');
  await expect(row(page, 'c')).toBeHidden();
  // The last one is gone, so the one before it has the focus.
  await expect(row(page, 'b.txt')).toBeFocused();
  await expect(row(page, 'dir')).toBeVisible();

  await pick(page, 'dir', 'delete');
  await press(page, 'files-delete-confirm-button');
  await expect(bar(page)).toContainText('Deleted dir');
  await expect(row(page, 'dir')).toBeHidden();
  await expect(row(page, 'b.txt')).toBeVisible();
});

test('a running delete counts, holds the other buttons, asks before a disconnect and can be cancelled', async ({ page }) => {
  await openScene(page, 'holding');
  // As the service tells it while a delete runs.
  let transfer: object | null = null;
  await page.route('**/service/state', async (route) => {
    const answer = await (await route.fetch()).json();
    const state = JSON.parse(answer.body);
    if (transfer) state.transfer = { ...transfer, serverId: state.servers[0]?.id };
    await route.fulfill({ json: { ...answer, body: JSON.stringify(state) } });
  });
  transfer = { id: 'd', kind: 'delete', serverName: 'holding', name: 'dir', done: 1234, total: 0, index: 0, count: 1, status: 'running', message: '', folder: '/tmp/scene', canRetry: false };
  await page.reload();
  await tab(page, 'files').click();
  await show(page, '/tmp/scene');

  await expect(bar(page)).toContainText('Deleting dir');
  await expect(page.getByTestId('transfer-bar-progress')).toHaveText('1,234 items deleted');
  for (const id of ['files-new-file-button', 'files-new-folder-button', 'files-upload-button']) {
    await expect(page.getByTestId(id)).toBeDisabled();
    await expect(page.getByTestId(id)).toHaveAttribute('title', 'Wait until the delete ends.');
  }
  await row(page, 'b.txt').click({ button: 'right' });
  for (const item of ['rename', 'delete', 'download']) await expect(page.getByTestId(`files-menu-${item}-button`)).toBeDisabled();
  await page.keyboard.press('Escape');
  await row(page, 'b.txt').press('Delete');
  await row(page, 'b.txt').press('F2');
  await expect(page.getByTestId('files-delete')).toBeHidden();
  await expect(page.getByTestId('files-rename')).toBeHidden();
  expect(await toasts(page)).toEqual(['Wait until the delete ends.', 'Wait until the delete ends.']);

  await pickFromMenu(page, 'disconnect');
  await expect(page.getByTestId('server-disconnect')).toContainText('Stop deleting?');
  await expect(page.getByTestId('server-disconnect')).toContainText('Disconnecting from holding stops deleting dir.');
  await press(page, 'server-disconnect-cancel-button');
  await pickFromMenu(page, 'remove');
  await expect(page.getByTestId('server-remove')).toContainText('Deleting dir stops.');
  await press(page, 'server-remove-cancel-button');

  const cancelled = page.waitForRequest('**/service/transfer/cancel');
  await page.getByTestId('transfer-bar-cancel-button').click();
  expect((await cancelled).postData()).toBe('{"id":"d"}');
});

test('a delete that leaves items says so, and the list shows what is left', async ({ page }) => {
  await openScene(page, 'stuck');
  await tab(page, 'terminal').click();
  await page.keyboard.type('chmod 500 dir/deep; echo locked-$((1+1))');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('locked-2');
  await tab(page, 'files').click();
  await pick(page, 'dir', 'delete');
  await press(page, 'files-delete-confirm-button');
  await expect(bar(page)).toContainText('Some items in dir remain. The user deploy is not allowed to delete them.');
  await expect(page.getByTestId('transfer-bar-retry-button')).toBeHidden();
  await expect(row(page, 'dir')).toBeVisible();
  await page.getByTestId('transfer-bar-dismiss-button').click();
  await expect(bar(page)).toBeHidden();
  await tab(page, 'terminal').click();
  // Or the next run could not clear the folder.
  await page.keyboard.type('chmod 700 dir/deep; echo unlocked-$((1+1))');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('unlocked-2');
});

test('a rename that is refused after its window was closed is still told, and leaves the newer folder alone', async ({ page }) => {
  await openScene(page, 'closed');
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/service/files/rename', async (route) => {
    await released;
    await route.continue();
  });
  await pick(page, 'b.txt', 'rename');
  await page.getByTestId('files-rename-name-input').fill('c');
  await page.getByTestId('files-rename-name-input').press('Enter');
  await press(page, 'files-rename-cancel-button');
  await row(page, 'dir').click();
  await expect(path(page)).toHaveValue('/tmp/scene/dir');
  const answered = page.waitForResponse('**/service/files/rename');
  release();
  await answered;
  await expect.poll(() => toasts(page)).toEqual(['c already exists here. Choose another name.']);
  await expect(path(page)).toHaveValue('/tmp/scene/dir');
});

