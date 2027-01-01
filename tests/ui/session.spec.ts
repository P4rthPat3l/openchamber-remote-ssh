import type { Page } from '@playwright/test';
import { startProxy } from '../service/harness.ts';
import { expect, fill, firstFiles, open, path, press, row, screen, setup, show, tab, test, trust } from './fixtures.ts';

const editor = (page: Page) => page.getByTestId('file-editor-input');

test('reloading restores the tab and folder, including Overview', async ({ page }) => {
  await open(page, 'restore');
  await firstFiles(page);
  await show(page, '/srv/files/sub');
  await expect(row(page, 'inside.txt')).toBeVisible();

  await page.reload();
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(tab(page, 'files')).toHaveAttribute('aria-selected', 'true');
  await expect(path(page)).toHaveValue('/srv/files/sub');
  await expect(row(page, 'inside.txt')).toBeVisible();

  await tab(page, 'overview').click();
  await expect(page.getByTestId('overview')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(tab(page, 'overview')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('overview')).toBeVisible();

  await page.getByTestId('server-back-button').click();
  await expect(page.getByTestId('servers')).toBeVisible();
});

test('after OpenChamber restarts, the saved server reconnects on its tab and folder', async ({ page }) => {
  await open(page, 'restart');
  await firstFiles(page);
  await show(page, '/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();
  const restarted = await page.request.post('/restart-service');
  expect(restarted.ok()).toBe(true);
  await page.reload();
  await expect(page.getByTestId('server')).toBeVisible();
  await expect(page.getByTestId('server-status')).toHaveText('Connected', { timeout: 15_000 });
  await expect(tab(page, 'files')).toHaveAttribute('aria-selected', 'true');
  await expect(path(page)).toHaveValue('/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();
});

test('a live connection reconnects automatically after a network drop', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  const proxy = await startProxy(port);
  try {
    await page.goto('/');
    await press(page, 'servers-add-button');
    await fill(page, { host: '127.0.0.1', port: String(proxy.port), user: 'deploy', keyPath, name: 'auto-ui' });
    await press(page, 'server-form-save-connect-button');
    await trust(page);
    proxy.block();
    proxy.cut();
    await expect(page.getByTestId('server-reconnecting')).toBeVisible();
    await expect(page.getByTestId('server-stop-reconnect-button')).toBeVisible();
    await expect(page.getByTestId('terminal')).toBeVisible();
    proxy.allow();
    await expect(page.getByTestId('server-status')).toHaveText('Connected', { timeout: 15_000 });
    await expect(page.getByTestId('server-reconnecting')).toBeHidden();
    await expect(screen(page)).toContainText('$');
    await page.keyboard.type('echo again-$((40+2))');
    await page.keyboard.press('Enter');
    await expect(screen(page)).toContainText('again-42');
  } finally {
    proxy.stop();
  }
});

test('an unsaved draft holds automatic reconnect until it is discarded', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  const proxy = await startProxy(port);
  try {
    await page.goto('/');
    await press(page, 'servers-add-button');
    await fill(page, { host: '127.0.0.1', port: String(proxy.port), user: 'deploy', keyPath, name: 'draft-ui' });
    await press(page, 'server-form-save-connect-button');
    await trust(page);
    await page.keyboard.type('rm -rf /tmp/draft-ui; mkdir -p /tmp/draft-ui; printf old > /tmp/draft-ui/a.txt; echo ready-$((40+2))');
    await page.keyboard.press('Enter');
    await expect(screen(page)).toContainText('ready-42');
    await tab(page, 'files').click();
    await show(page, '/tmp/draft-ui');
    await row(page, 'a.txt').click();
    await expect(editor(page)).toHaveValue('old');
    const held = page.waitForResponse((response) => response.url().includes('/service/reconnect/hold') && (response.request().postData() ?? '').includes('"isHeld":true'));
    await editor(page).fill('unsaved draft');
    await held;
    proxy.block();
    proxy.cut();
    await expect(page.getByTestId('server-ended')).toContainText('Connection lost');
    await expect(page.getByTestId('server-reconnecting')).toBeHidden();
    await expect(editor(page)).toHaveValue('unsaved draft');
    proxy.allow();
    await page.waitForTimeout(1500);
    await expect(page.getByTestId('server-ended')).toBeVisible();
    await expect(editor(page)).toHaveValue('unsaved draft');
    await page.getByTestId('file-back-button').click();
    await expect(page.getByTestId('file-unsaved')).toBeVisible();
    await press(page, 'file-unsaved-discard-button');
    await expect(page.getByTestId('server-reconnecting')).toBeVisible();
    await expect(page.getByTestId('server-status')).toHaveText('Connected', { timeout: 15_000 });
  } finally {
    proxy.stop();
  }
});
