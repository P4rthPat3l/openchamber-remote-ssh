import type { Page } from '@playwright/test';
import { expect, firstFiles, open, path, press, row, screen, show, tab, test } from './fixtures.ts';

const fileLine = (page: Page, name: string) => page.locator('.file-line').filter({ has: page.getByText(name, { exact: true }) });
const bookmark = (page: Page, path: string) =>
  page.getByTestId('files-places-menu').locator('[data-testid^="files-places-bookmark-"]').filter({ has: page.getByText(path, { exact: true }) });
const recent = (page: Page, path: string) =>
  page.getByTestId('files-places-menu').locator('[data-testid^="files-places-recent-"]').filter({ has: page.getByText(path, { exact: true }) });
const removeBookmark = (page: Page, path: string) => page.getByTestId('files-places-menu').locator(`[aria-label="Remove bookmark ${path}"]`);

async function openRowMenu(page: Page, name: string) {
  const line = fileLine(page, name);
  await line.hover();
  await line.locator('[data-testid^="files-row-menu-button-"]').click();
}

test('bookmark folders and files, open them from Places, and remove a bookmark', async ({ page }) => {
  await open(page, 'places');
  await firstFiles(page);
  await show(page, '/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();

  const star = page.getByTestId('files-bookmark-folder-button');
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('files-places-button').click();
  const places = page.getByTestId('files-places-menu');
  await expect(places).toBeVisible();
  await expect(bookmark(page, '/srv/files')).toBeVisible();
  await expect(recent(page, '/srv/files')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(places).toBeHidden();

  await openRowMenu(page, 'notes.txt');
  await expect(page.getByTestId('files-menu-bookmark-button')).toContainText('Bookmark');
  await page.getByTestId('files-menu-bookmark-button').click();
  await expect(page.getByTestId('files-menu')).toBeHidden();

  await row(page, 'sub').click();
  await expect(path(page)).toHaveValue('/srv/files/sub');
  await page.getByTestId('files-places-button').click();
  await expect(bookmark(page, '/srv/files/notes.txt')).toBeVisible();
  await bookmark(page, '/srv/files/notes.txt').click();
  await expect(path(page)).toHaveValue('/srv/files');
  await expect(page.getByTestId('file-editor-input')).toHaveValue(/first line/);
  await page.getByTestId('file-back-button').click();

  await page.getByTestId('files-places-button').click();
  await removeBookmark(page, '/srv/files/notes.txt').click();
  await expect(bookmark(page, '/srv/files/notes.txt')).toHaveCount(0);
  await expect(bookmark(page, '/srv/files')).toBeVisible();
  await expect(page.getByTestId('files-places-menu')).toBeFocused();
  await page.keyboard.press('Escape');

  await openRowMenu(page, 'notes.txt');
  await expect(page.getByTestId('files-menu-bookmark-button')).toContainText('Bookmark');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('files-menu')).toBeHidden();
});

test('recent folders are listed newest first and open from Places', async ({ page }) => {
  await open(page, 'recent');
  await firstFiles(page);
  await show(page, '/srv/files');
  await show(page, '/srv/files/sub');

  await page.getByTestId('files-places-button').click();
  const menu = page.getByTestId('files-places-menu');
  const paths = await menu.locator('[data-testid^="files-places-recent-"]').allTextContents();
  expect(paths).toEqual(['/srv/files/sub', '/srv/files', '/home/deploy']);
  await recent(page, '/srv/files').click();
  await expect(path(page)).toHaveValue('/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();
});

test('terminal star bookmarks the current path, and a bookmark jumps with cd', async ({ page }) => {
  await open(page, 'terminal-places-jump');
  const star = page.getByTestId('terminal-bookmark-folder-button');
  await expect(star).toBeEnabled();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('terminal-places-button').click();
  const menu = page.getByTestId('terminal-places-menu');
  await expect(menu).toHaveAttribute('aria-label', 'Bookmarks');
  const home = menu.locator('[data-testid^="terminal-places-bookmark-"]').filter({ has: page.getByText('/home/deploy', { exact: true }) });
  await expect(home).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('terminal-input').focus();
  await page.keyboard.type(`cd "/srv/it's here"`);
  await page.keyboard.press('Enter');
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('terminal-input').focus();
  await page.keyboard.type('cd ~');
  await page.keyboard.press('Enter');
  await expect(star).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.type('echo half-$((1+2))');
  await expect(screen(page)).toContainText('echo half-$((1+2))');
  await page.getByTestId('terminal-places-button').click();
  const bookmark = menu.locator('[data-testid^="terminal-places-bookmark-"]').filter({ has: page.getByText("/srv/it's here", { exact: true }) });
  await expect(bookmark).toBeVisible();
  await bookmark.click();
  await expect(menu).toBeHidden();
  await expect(page.getByTestId('terminal-input')).toBeFocused();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.type('echo now-$PWD');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText("now-/srv/it's here");
  await expect(screen(page)).not.toContainText('half-3');

  await page.reload();
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(page.getByTestId('terminal-bookmark-folder-button')).toHaveAttribute('aria-pressed', 'true');
});

test('terminal and Files share folder bookmarks while file bookmarks stay in Files', async ({ page }) => {
  await open(page, 'terminal-places-shared');
  await page.getByTestId('terminal-places-button').click();
  const menu = page.getByTestId('terminal-places-menu');
  await expect(page.getByTestId('terminal-places-empty')).toHaveText('No bookmarks yet.');
  await page.getByTestId('terminal-places-add-button').click();
  const dialog = page.getByTestId('terminal-bookmark-path');
  await expect(dialog).toBeVisible();
  const input = page.getByTestId('terminal-bookmark-path-input');
  await input.fill('srv/files');
  await press(page, 'terminal-bookmark-path-confirm-button');
  await expect(page.getByTestId('terminal-bookmark-path-error')).toHaveText('Enter a full path that starts with /.');
  await expect(dialog).toBeVisible();
  await input.fill('/srv/files/');
  await press(page, 'terminal-bookmark-path-confirm-button');
  await expect(dialog).toBeHidden();
  await page.getByTestId('terminal-places-button').click();
  const folder = menu.locator('[data-testid^="terminal-places-bookmark-"]').filter({ has: page.getByText('/srv/files', { exact: true }) });
  await expect(folder).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  await page.getByTestId('terminal-input').focus();
  await page.keyboard.type('cd /srv/files');
  await page.keyboard.press('Enter');
  const star = page.getByTestId('terminal-bookmark-folder-button');
  await expect(star).toHaveAttribute('aria-pressed', 'true');

  await tab(page, 'files').click();
  await firstFiles(page);
  await show(page, '/srv/files');
  await page.getByTestId('files-places-button').click();
  await expect(bookmark(page, '/srv/files')).toBeVisible();
  await page.keyboard.press('Escape');
  await openRowMenu(page, 'notes.txt');
  await page.getByTestId('files-menu-bookmark-button').click();
  await expect(page.getByTestId('files-menu')).toBeHidden();

  await tab(page, 'terminal').click();
  await page.getByTestId('terminal-places-button').click();
  await expect(folder).toBeVisible();
  await expect(menu.getByText('/srv/files/notes.txt', { exact: true })).toHaveCount(0);
  await menu.locator('[aria-label="Remove bookmark /srv/files"]').click();
  await expect(folder).toHaveCount(0);
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await expect(menu).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(page.getByTestId('terminal-places-button')).toBeFocused();

  await tab(page, 'files').click();
  await page.getByTestId('files-places-button').click();
  await expect(bookmark(page, '/srv/files')).toHaveCount(0);
  await expect(bookmark(page, '/srv/files/notes.txt')).toBeVisible();
});

test('a bookmark and recent folder still show after a reload', async ({ page }) => {
  await open(page, 'places-saved');
  await firstFiles(page);
  await show(page, '/srv/files');
  await page.getByTestId('files-bookmark-folder-button').click();
  await expect(page.getByTestId('files-bookmark-folder-button')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(tab(page, 'files')).toHaveAttribute('aria-selected', 'true');
  await expect(path(page)).toHaveValue('/srv/files');
  await expect(page.getByTestId('files-bookmark-folder-button')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('files-places-button').click();
  await expect(bookmark(page, '/srv/files')).toBeVisible();
  await expect(recent(page, '/srv/files')).toBeVisible();
});
