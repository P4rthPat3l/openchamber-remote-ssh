import { createHash } from 'node:crypto';
import type { Page } from '@playwright/test';
import { expect, firstFiles, open, press, row, screen, tab, test, toasts } from './fixtures.ts';

const editor = (page: Page) => page.getByTestId('file-editor-input');
const saveButton = (page: Page) => page.getByTestId('file-save-button').getByRole('button');

async function openWithFiles(page: Page, name: string, script: string) {
  await open(page, name);
  await page.keyboard.type(`${script}; echo made-$((1+1))`);
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('made-2');
  await firstFiles(page);
}

async function showFolder(page: Page, folder: string) {
  const input = page.getByTestId('files-path-input');
  await input.fill(folder);
  await input.press('Enter');
  await expect(input).toHaveValue(folder);
}

async function runTerminal(page: Page, line: string) {
  await tab(page, 'terminal').click();
  await page.keyboard.type(`${line}; echo ok-$((40+2))`);
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('ok-42');
}

test('edit a text file, save it with Ctrl+S, and keep its permissions', async ({ page }) => {
  await openWithFiles(page, 'editing', `mkdir -p /tmp/editing && printf 'one\\ntwo\\n' > /tmp/editing/notes.txt && chmod 640 /tmp/editing/notes.txt`);
  await showFolder(page, '/tmp/editing');
  await row(page, 'notes.txt').click();
  const input = editor(page);
  await expect(page.getByTestId('file-status')).toHaveText('Saved');
  await expect(input).toHaveValue('one\ntwo\n');
  await expect(page.locator('.file-numbers')).toHaveText('1\n2');
  await expect(saveButton(page)).toBeDisabled();
  await input.fill('one\ntwo\nthree\n');
  await expect(page.getByTestId('file-status')).toHaveText('Unsaved changes');
  await expect(page.locator('.file-numbers')).toHaveText('1\n2\n3');
  await expect(saveButton(page)).toBeEnabled();
  await page.keyboard.press('Control+s');
  await expect(page.getByTestId('file-status')).toHaveText('Saved');
  await expect(saveButton(page)).toBeDisabled();

  const digest = createHash('md5').update('one\ntwo\nthree\n').digest('hex');
  await runTerminal(page, `md5sum /tmp/editing/notes.txt; stat -c %a /tmp/editing/notes.txt`);
  await expect(screen(page)).toContainText(digest);
  await expect(screen(page)).toContainText('640');
  await tab(page, 'files').click();
  await expect(editor(page)).toHaveValue('one\ntwo\nthree\n');
  await page.getByTestId('file-back-button').click();
  await expect(page.getByTestId('file-reader')).toBeHidden();
  await expect(row(page, 'notes.txt')).toContainText('14 B');
  expect(await toasts(page)).toEqual([]);
});

test('unsaved changes ask before leaving, and can be kept, discarded or saved', async ({ page }) => {
  await openWithFiles(page, 'guard', `mkdir -p /tmp/guard && printf 'old' > /tmp/guard/a.txt`);
  await showFolder(page, '/tmp/guard');
  await row(page, 'a.txt').click();
  await editor(page).fill('new one');
  await page.getByTestId('file-back-button').click();
  const dialog = page.getByTestId('file-unsaved');
  await expect(dialog).toContainText('Save changes to a.txt?');
  await expect(dialog).toContainText('Your changes are not on the server yet.');
  await press(page, 'file-unsaved-cancel-button');
  await expect(dialog).toBeHidden();
  await expect(editor(page)).toHaveValue('new one');

  await page.getByTestId('file-back-button').click();
  await press(page, 'file-unsaved-discard-button');
  await expect(page.getByTestId('file-reader')).toBeHidden();
  await row(page, 'a.txt').click();
  await expect(editor(page)).toHaveValue('old');

  await editor(page).fill('new two');
  await page.getByTestId('file-back-button').click();
  await press(page, 'file-unsaved-confirm-button');
  await expect(page.getByTestId('file-reader')).toBeHidden();
  await row(page, 'a.txt').click();
  await expect(editor(page)).toHaveValue('new two');
  await expect(page.getByTestId('file-status')).toHaveText('Saved');
  expect(await toasts(page)).toEqual([]);
});

test('leaving the server, disconnecting or reconnecting warns about unsaved changes', async ({ page }) => {
  await openWithFiles(page, 'guard-server', `mkdir -p /tmp/guard-server && printf 'old' > /tmp/guard-server/a.txt`);
  await showFolder(page, '/tmp/guard-server');
  await row(page, 'a.txt').click();
  await editor(page).fill('changed');

  await page.getByTestId('server-back-button').click();
  const leave = page.getByTestId('server-leave-unsaved');
  await expect(leave).toContainText('Leave with unsaved changes?');
  await expect(leave).toContainText('a.txt');
  await press(page, 'server-leave-unsaved-cancel-button');
  await expect(leave).toBeHidden();
  await expect(editor(page)).toHaveValue('changed');

  await page.getByTestId('server-menu-button').click();
  await page.getByTestId('server-menu-disconnect-button').click();
  const disconnect = page.getByTestId('server-disconnect');
  await expect(disconnect).toContainText('Discard unsaved changes?');
  await expect(disconnect).toContainText('Your unsaved changes to a.txt will be lost.');
  await press(page, 'server-disconnect-cancel-button');
  await expect(editor(page)).toHaveValue('changed');

  await tab(page, 'terminal').click();
  await page.keyboard.type('exit');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-ended')).toBeVisible();
  await press(page, 'server-reconnect-button');
  const reconnect = page.getByTestId('server-reconnect-unsaved');
  await expect(reconnect).toContainText('Reconnect and discard changes?');
  await press(page, 'server-reconnect-unsaved-cancel-button');
  await expect(reconnect).toBeHidden();
  await tab(page, 'files').click();
  await expect(editor(page)).toHaveValue('changed');

  await page.getByTestId('server-back-button').click();
  await press(page, 'server-leave-unsaved-confirm-button');
  await expect(page.getByTestId('servers')).toBeVisible();
  expect(await toasts(page)).toEqual([]);
});

test('a file changed on the server needs an explicit overwrite or reload', async ({ page }) => {
  await openWithFiles(page, 'conflict', `mkdir -p /tmp/conflict && printf 'remote one' > /tmp/conflict/a.txt`);
  await showFolder(page, '/tmp/conflict');
  await row(page, 'a.txt').click();
  await editor(page).fill('local one');
  await runTerminal(page, `printf 'remote two' > /tmp/conflict/a.txt`);
  await tab(page, 'files').click();
  await expect(editor(page)).toHaveValue('local one');

  await saveButton(page).click();
  const dialog = page.getByTestId('file-conflict');
  await expect(dialog).toContainText('a.txt changed on the server');
  await expect(dialog).toContainText('changed on the server since you opened it');
  await press(page, 'file-conflict-cancel-button');
  await expect(dialog).toBeHidden();
  await expect(editor(page)).toHaveValue('local one');
  await expect(page.getByTestId('file-status')).toHaveText('Unsaved changes');

  await saveButton(page).click();
  await press(page, 'file-conflict-confirm-button');
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('file-status')).toHaveText('Saved');
  await runTerminal(page, `cat /tmp/conflict/a.txt`);
  await expect(screen(page)).toContainText('local one');
  await tab(page, 'files').click();

  await editor(page).fill('local two');
  await runTerminal(page, `printf 'remote three' > /tmp/conflict/a.txt`);
  await tab(page, 'files').click();
  await saveButton(page).click();
  await expect(dialog).toBeVisible();
  await press(page, 'file-conflict-reload-button');
  await expect(dialog).toBeHidden();
  await expect(editor(page)).toHaveValue('remote three');
  await expect(page.getByTestId('file-status')).toHaveText('Saved');
  expect(await toasts(page)).toEqual([]);
});

test('a file with mixed line endings opens read-only, and CRLF is kept when saving', async ({ page }) => {
  await openWithFiles(page, 'endings', `mkdir -p /tmp/endings && printf 'a\\r\\nb\\n' > /tmp/endings/mixed.txt && printf 'one\\r\\ntwo\\r\\n' > /tmp/endings/crlf.txt`);
  await showFolder(page, '/tmp/endings');
  await row(page, 'mixed.txt').click();
  await expect(page.getByTestId('file-status')).toHaveText('Read only');
  await expect(page.getByTestId('file-editor-input')).toBeHidden();
  await expect(page.getByTestId('file-save-button')).toBeHidden();
  await expect(page.getByTestId('file-content')).toContainText(/a[\s\S]*b/);
  await page.getByTestId('file-back-button').click();
  await expect(page.getByTestId('file-reader')).toBeHidden();

  await row(page, 'crlf.txt').click();
  await expect(editor(page)).toHaveValue('one\ntwo\n');
  await editor(page).fill('one\ntwo\nthree\n');
  await saveButton(page).click();
  await expect(page.getByTestId('file-status')).toHaveText('Saved');
  const digest = createHash('md5').update('one\r\ntwo\r\nthree\r\n').digest('hex');
  await runTerminal(page, `md5sum /tmp/endings/crlf.txt`);
  await expect(screen(page)).toContainText(digest);
  await tab(page, 'files').click();
  await page.getByTestId('file-back-button').click();
  await expect(page.getByTestId('file-reader')).toBeHidden();
  expect(await toasts(page)).toEqual([]);
});
