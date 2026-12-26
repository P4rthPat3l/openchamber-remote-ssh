import { expect, fill, press, screen, setup, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

const folderInput = (page: Page) => page.getByTestId('server-form-folder-input');
const picker = (page: Page) => page.getByTestId('server-form-folder-picker');

test('a test asks for trust, signs in, and saves nothing until Save', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'checked' });
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-trust')).toContainText('Is this the right server?');
  await expect(page.getByTestId('server-form-trust')).toContainText('SHA256:');
  await press(page, 'server-form-trust-confirm-button');
  await expect(page.getByTestId('server-form-test-result')).toHaveText('Connected to 127.0.0.1 as deploy.');

  // Changing the address discards the result and the trust given in this form.
  await fill(page, { host: '127.0.0.2' });
  await expect(page.getByTestId('server-form-test-result')).toBeHidden();
  await fill(page, { host: '127.0.0.1' });
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-trust')).toBeVisible();
  await press(page, 'server-form-trust-cancel-button');
  await expect(page.getByTestId('server-form-trust')).toBeHidden();

  await page.getByTestId('server-form-back-button').click();
  await expect(page.getByTestId('servers-empty')).toBeVisible();
});

test('Save after a trusted test keeps the trust, and the first connection does not ask again', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'kept' });
  await press(page, 'server-form-test-button');
  await press(page, 'server-form-trust-confirm-button');
  await expect(page.getByTestId('server-form-test-result')).toBeVisible();
  await press(page, 'server-form-save-button');
  const row = page.getByTestId('servers-all-group').locator('.server-open').filter({ hasText: 'kept' });
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(page.getByTestId('server-trust')).toBeHidden();
  await expect(screen(page)).toContainText('$');
});

test('a missing or wrong password says so, and the right one succeeds without trusting again', async ({ page }) => {
  const { port } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'admin', name: 'password-check' });
  await page.getByTestId('server-form-auth-password').check();
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-secret-error')).toHaveText('Type the password to test.');
  await expect(page.getByTestId('server-form-trust')).toBeHidden();

  await fill(page, { secret: 'wrong' });
  await press(page, 'server-form-test-button');
  await press(page, 'server-form-trust-confirm-button');
  await expect(page.getByTestId('server-form-test-error')).toContainText('Could not sign in');
  await expect(page.getByTestId('server-form-test-error')).toContainText('The server did not accept this password.');
  await expect(page.getByTestId('server-form-secret-input')).toHaveValue('wrong');

  await fill(page, { secret: 'correct horse' });
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-test-result')).toHaveText('Connected to 127.0.0.1 as admin.');
  await expect(page.getByTestId('server-form-trust')).toBeHidden();
  await page.getByTestId('server-form-back-button').click();
  await expect(page.getByTestId('servers-empty')).toBeVisible();
});

test('Browse folders trusts, lists only folders, navigates and fills the folder', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'picker', folder: '/srv/files' });
  await page.getByTestId('server-form-folder-browse-button').click();
  await expect(page.getByTestId('server-form-trust')).toContainText('Trust and browse');
  await press(page, 'server-form-trust-confirm-button');
  await expect(picker(page)).toBeVisible();
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/srv/files');
  await expect(picker(page).getByText('notes.txt')).toHaveCount(0);
  await expect(picker(page).getByRole('button', { name: 'Beta' })).toBeVisible();
  await expect(picker(page).getByRole('button', { name: 'notes.txt' })).toHaveCount(0);

  await picker(page).getByRole('button', { name: 'sub' }).click();
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/srv/files/sub');
  await picker(page).getByRole('button', { name: 'inner' }).click();
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/srv/files/sub/inner');
  await expect(picker(page).getByTestId('folder-picker-list')).toContainText('No folders here.');
  await expect(page.getByTestId('server-form-folder-picker-confirm-button').getByRole('button')).toBeEnabled();

  await page.getByTestId('folder-picker-up-button').click();
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/srv/files/sub');
  await press(page, 'folder-picker-home-button');
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/home/deploy');
  await expect(picker(page).getByRole('button', { name: 'projects' })).toBeVisible();
  await press(page, 'server-form-folder-picker-cancel-button');
  await expect(picker(page)).toBeHidden();
  await expect(folderInput(page)).toHaveValue('/srv/files');

  // The same form reuses the test connection and asks nothing again.
  await page.getByTestId('server-form-folder-browse-button').click();
  await expect(picker(page)).toBeVisible();
  await expect(page.getByTestId('server-form-trust')).toBeHidden();
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/srv/files');
  await picker(page).getByRole('button', { name: 'sub' }).click();
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/srv/files/sub');
  await press(page, 'server-form-folder-picker-confirm-button');
  await expect(picker(page)).toBeHidden();
  await expect(folderInput(page)).toHaveValue('/srv/files/sub');

  await press(page, 'server-form-save-connect-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(page.getByTestId('server-trust')).toBeHidden();
  await expect(screen(page)).toContainText('$');
  await page.keyboard.type('pwd');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('/srv/files/sub');
});

test('a failed test clears its field message on the next test, and Save still works without Test', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'admin', name: 'after-failure' });
  await page.getByTestId('server-form-auth-password').check();
  await fill(page, { secret: 'correct horse' });
  let calls = 0;
  await page.route('**/service/probe/start', async (route) => {
    if (calls++ > 0) return route.continue();
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ status: 400, body: JSON.stringify({ error: { code: 'BAD_FIELD', message: 'Some fields need a change.', fields: { secret: 'Type the password to test.' } } }) }),
    });
  });
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-secret-error')).toHaveText('Type the password to test.');
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-secret-error')).toHaveCount(0);
  await press(page, 'server-form-trust-confirm-button');
  await expect(page.getByTestId('server-form-test-result')).toHaveText('Connected to 127.0.0.1 as admin.');
  await expect(page.getByTestId('server-form-secret-error')).toHaveCount(0);
  await page.unroute('**/service/probe/start');
  await page.getByTestId('server-form-back-button').click();
  await expect(page.getByTestId('servers-empty')).toBeVisible();

  // Save works without pressing Test, and does not need the password to be tested first.
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'untested' });
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('servers-all-group')).toContainText('untested');
});

test('a missing folder in Browse shows the reason, and Home still works', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'missing-folder', folder: '/srv/nothing' });
  await page.getByTestId('server-form-folder-browse-button').click();
  await press(page, 'server-form-trust-confirm-button');
  await expect(picker(page)).toBeVisible();
  await expect(picker(page).getByTestId('folder-picker-error')).toContainText('There is no folder at /srv/nothing.');
  // Nothing has loaded, so it cannot be chosen.
  await expect(page.getByTestId('server-form-folder-picker-confirm-button').getByRole('button')).toBeDisabled();
  await press(page, 'folder-picker-home-button');
  await expect(picker(page).getByTestId('folder-picker-path')).toHaveText('/home/deploy');
  await expect(picker(page).getByRole('button', { name: 'projects' })).toBeVisible();
  await press(page, 'server-form-folder-picker-cancel-button');
  await expect(folderInput(page)).toHaveValue('/srv/nothing');
  await page.getByTestId('server-form-back-button').click();
  await expect(page.getByTestId('servers-empty')).toBeVisible();
});
