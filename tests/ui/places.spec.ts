import type { Page } from '@playwright/test';
import { expect, firstFiles, open, path, row, show, tab, test } from './fixtures.ts';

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
