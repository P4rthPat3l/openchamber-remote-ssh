import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, fill, open, pickFromMenu, press, screen, setup, test, toasts, trust } from './fixtures.ts';

const PASSWORD = 'correct horse';
const inProject = `/?dir=${encodeURIComponent(process.cwd())}`;

test('a host from ~/.ssh/config fills in the form, and one behind a jump host cannot be chosen', async ({ page }) => {
  const { port, keyPath, home } = await setup(page);
  copyFileSync(keyPath, join(home, '.ssh/shop key'));
  writeFileSync(join(home, '.ssh/config'), `Host shop\n  HostName 127.0.0.1\n  Port ${port}\n  User deploy\n  IdentityFile "~/.ssh/shop key"\nHost shop-db\n  ProxyJump shop\n`);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await page.getByTestId('server-form-host-input').pressSequentially('sho');
  await expect(page.getByTestId('server-form-host-suggestion-shop-db')).toContainText('not imported');
  await page.getByTestId('server-form-host-suggestion-shop-db').click({ force: true });
  await expect(page.getByTestId('server-form-user-input')).toHaveValue('');
  // By keyboard.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-form-user-input')).toHaveValue('deploy');
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue('~/.ssh/shop key');
  await expect(page.getByTestId('server-form-port-input')).toHaveValue(String(port));
  // By mouse.
  await fill(page, { keyPath: 'shop' });
  await page.getByTestId('server-form-keyPath-suggestion-~/.ssh/shop key').click();
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue('~/.ssh/shop key');
  await press(page, 'server-form-save-connect-button');
  await trust(page);
  await pickFromMenu(page, 'copy');
  expect(await page.evaluate(() => window.harness.clipboard)).toEqual([`ssh -i '~/.ssh/shop key' -p ${port} -- deploy@127.0.0.1`]);
});

test('an SSH agent server hides key and password fields, connects, and copies an ssh command without -i', async ({ page }) => {
  const { port } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', name: 'agent' });
  await page.getByTestId('server-form-auth-agent').check();
  await expect(page.getByTestId('server-form-keyPath-input')).toBeHidden();
  await expect(page.getByTestId('server-form-secret-input')).toBeHidden();
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-trust')).toContainText('SHA256:');
  await press(page, 'server-form-trust-confirm-button');
  await expect(page.getByTestId('server-form-test-result')).toHaveText('Connected to 127.0.0.1 as deploy.');
  await press(page, 'server-form-save-connect-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(screen(page)).toContainText('$');
  await pickFromMenu(page, 'copy');
  expect(await page.evaluate(() => window.harness.clipboard)).toEqual([`ssh -p ${port} -- deploy@127.0.0.1`]);
});

test('a saved password signs in without a question, and is never shown again', async ({ page }) => {
  const { port } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'admin', name: 'nas' });
  await page.getByTestId('server-form-auth-password').check();
  // Save is ticked, so a password is needed.
  await press(page, 'server-form-save-connect-button');
  await expect(page.getByTestId('server-form-secret-error')).toHaveText('Type it here, or untick Save.');
  await fill(page, { secret: PASSWORD });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
  await pickFromMenu(page, 'disconnect');
  await press(page, 'server-connect-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');

  await pickFromMenu(page, 'edit');
  await expect(page.getByTestId('server-form-secret-input')).toHaveValue('');
  await expect(page.getByTestId('server-form-secret-input')).toHaveAttribute('placeholder', 'Saved');
  // Another user means another password.
  await fill(page, { user: 'deploy' });
  await expect(page.getByTestId('server-form-secret-input')).toHaveAttribute('placeholder', '');
  await fill(page, { user: 'admin', name: 'renamed' });
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('servers-all-group')).toContainText('renamed');
  await expect(page.getByTestId('servers-all-group')).toContainText('Connected');
  expect(await toasts(page)).toEqual([]);
});

test('a password that is not saved is used once, then asked for, and says when it is wrong', async ({ page }) => {
  const { port } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'admin', name: 'asked' });
  await page.getByTestId('server-form-auth-password').check();
  await fill(page, { secret: PASSWORD });
  const saved = page.getByTestId('server-form-secret-save-checkbox').getByRole('checkbox');
  await saved.click();
  await press(page, 'server-form-save-connect-button');
  // The typed password outlives the trust question.
  await trust(page);
  await pickFromMenu(page, 'disconnect');
  await press(page, 'server-connect-button');
  await expect(page.getByTestId('server-secret')).toContainText('Password for asked');
  await page.getByTestId('server-secret-value-save-checkbox').getByRole('checkbox').click();
  await page.getByTestId('server-secret-value-input').focus();
  await page.keyboard.type('wrong');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-secret-value-error')).toContainText('did not accept');
  // Save stays ticked after a wrong one.
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(screen(page)).toContainText('$');
  await page.keyboard.type('exit');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-ended')).toBeVisible();
  // Save and connect also connects after an ended session.
  await pickFromMenu(page, 'edit');
  await expect(page.getByTestId('server-form-secret-input')).toHaveAttribute('placeholder', 'Saved');
  // What was typed for one way to sign in does not become the other's.
  await fill(page, { secret: 'typed' });
  await page.getByTestId('server-form-auth-key').check();
  await page.getByTestId('server-form-auth-password').check();
  await expect(page.getByTestId('server-form-secret-input')).toHaveValue('');
  await press(page, 'server-form-save-connect-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
});

test('a passphrase is asked for only when the key has one', async ({ page }) => {
  const { port, keyPath, lockedKeyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'locked' });
  await page.waitForTimeout(400);
  await expect(page.getByTestId('server-form-secret-input')).toBeHidden();
  await fill(page, { keyPath: lockedKeyPath });
  await fill(page, { secret: 'open sesame' });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
});

test('a public key path resolves to its private key and asks for its passphrase', async ({ page }) => {
  const { port, lockedKeyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath: `${lockedKeyPath}.pub`, name: 'pub-key' });
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue(lockedKeyPath);
  await expect(page.getByTestId('server-form-secret-input')).toBeVisible();
  await fill(page, { secret: 'open sesame' });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
});

test('a public key with no matching private key shows the message under the field', async ({ page }) => {
  const { port, lockedKeyPath, home } = await setup(page);
  const orphan = join(home, '.ssh', 'unmatched.pub');
  copyFileSync(`${lockedKeyPath}.pub`, orphan);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath: orphan, name: 'orphan' });
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('server-form-keyPath-error')).toHaveText(
    'No private key matches this public key. Put the private key beside the public key, or choose the private key instead.',
  );
});

test('the Private key browse button chooses a key file anywhere on this computer', async ({ page }) => {
  const { port, keyPath, home } = await setup(page);
  const keys = join(home, 'keys-for-picker');
  mkdirSync(join(keys, 'sub'), { recursive: true });
  copyFileSync(keyPath, join(keys, 'my key'));
  writeFileSync(join(keys, 'notes.txt'), 'not a key');
  await page.goto('/');
  await press(page, 'servers-add-button');
  await page.getByTestId('server-form-key-browse-button').click();
  const picker = page.getByTestId('server-form-key-picker');
  await expect(picker).toBeVisible();
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~/.ssh');
  await expect(picker.getByTestId('key-picker-list')).toBeVisible();
  await press(page, 'key-picker-home-button');
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~');
  await expect(picker.getByRole('button', { name: '.ssh', exact: true })).toBeVisible();
  await picker.getByRole('button', { name: 'keys-for-picker', exact: true }).click();
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~/keys-for-picker');
  await picker.getByRole('button', { name: 'sub', exact: true }).click();
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~/keys-for-picker/sub');
  await expect(picker.getByTestId('key-picker-list')).toContainText('No files or folders here.');
  await page.getByTestId('key-picker-up-button').click();
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~/keys-for-picker');
  const notes = picker.getByRole('button', { name: 'notes.txt', exact: true });
  const myKey = picker.getByRole('button', { name: 'my key', exact: true });
  await notes.click();
  await expect(notes).toHaveAttribute('aria-pressed', 'true');
  await myKey.click();
  await expect(myKey).toHaveAttribute('aria-pressed', 'true');
  await expect(notes).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('server-form-key-picker-confirm-button').getByRole('button')).toBeEnabled();
  await press(page, 'server-form-key-picker-cancel-button');
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue('');

  await page.getByTestId('server-form-key-browse-button').click();
  await expect(picker).toBeVisible();
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~/.ssh');
  await press(page, 'key-picker-home-button');
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~');
  await picker.getByRole('button', { name: 'keys-for-picker', exact: true }).click();
  await picker.getByRole('button', { name: 'my key', exact: true }).click();
  await press(page, 'server-form-key-picker-confirm-button');
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue('~/keys-for-picker/my key');

  await page.getByTestId('server-form-key-browse-button').click();
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~/keys-for-picker');
  await expect(picker.getByRole('button', { name: 'my key', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'server-form-key-picker-cancel-button');
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue('~/keys-for-picker/my key');

  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', name: 'browsed' });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
});

test('a public key chosen with Browse resolves to its private key and asks for the passphrase', async ({ page }) => {
  const { port, lockedKeyPath, home } = await setup(page);
  const folder = join(home, 'pub-picker');
  mkdirSync(folder, { recursive: true });
  copyFileSync(lockedKeyPath, join(folder, 'locked'));
  copyFileSync(`${lockedKeyPath}.pub`, join(folder, 'locked.pub'));
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', name: 'picked-pub-key' });
  await page.getByTestId('server-form-key-browse-button').click();
  const picker = page.getByTestId('server-form-key-picker');
  await expect(picker).toBeVisible();
  await press(page, 'key-picker-home-button');
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~');
  await picker.getByRole('button', { name: 'pub-picker', exact: true }).click();
  await picker.getByRole('button', { name: 'locked.pub', exact: true }).click();
  await press(page, 'server-form-key-picker-confirm-button');
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue('~/pub-picker/locked');
  await expect(page.getByTestId('server-form-secret-input')).toBeVisible();
  await fill(page, { secret: 'open sesame' });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
});

test('a failed local key listing says why, cannot confirm, and Home recovers', async ({ page }) => {
  await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await page.route(
    '**/service/local/files',
    (route) =>
      route.fulfill({
        json: { status: 400, body: JSON.stringify({ error: { code: 'FAILED', message: 'There is no folder at /gone.' } }) },
      }),
    { times: 1 },
  );
  await page.getByTestId('server-form-key-browse-button').click();
  const picker = page.getByTestId('server-form-key-picker');
  await expect(picker.getByTestId('key-picker-error')).toHaveText('There is no folder at /gone.');
  await expect(page.getByTestId('server-form-key-picker-confirm-button').getByRole('button')).toBeDisabled();
  await press(page, 'key-picker-home-button');
  await expect(picker.getByTestId('key-picker-path')).toHaveText('~');
  await expect(picker.getByTestId('key-picker-error')).toHaveCount(0);
  await expect(picker.getByRole('button', { name: '.ssh', exact: true })).toBeVisible();
  await expect(page.getByTestId('server-form-key-picker-confirm-button').getByRole('button')).toBeDisabled();
});

test('a server moves between groups, and is removed after a question', async ({ page }) => {
  const { keyPath } = await setup(page);
  await page.goto(inProject);
  await press(page, 'servers-add-button');
  await fill(page, { host: 'example.com', user: 'deploy', keyPath, name: 'moving' });
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('servers-project-group')).toContainText('moving');
  const row = page.getByTestId('servers-project-group').locator('.server-row');
  await row.click({ button: 'right' });
  await page.getByTestId('server-menu-edit-button').click();
  await page.getByTestId('server-form-scope-all').check();
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('servers-all-group')).toContainText('moving');
  await expect(page.getByTestId('servers-project-group')).toContainText('No servers here yet');

  // With the keyboard: Tab reaches the row's buttons.
  await page.getByTestId('servers-all-group').locator('.server-open').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await expect(page.getByTestId('server-menu-remove-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-remove')).toContainText('Remove moving?');
  await press(page, 'server-remove-cancel-button');
  await expect(page.getByTestId('servers-all-group')).toContainText('moving');
  await page.getByTestId('servers-all-group').locator('.server-row').click({ button: 'right' });
  await page.getByTestId('server-menu-remove-button').click();
  await press(page, 'server-remove-confirm-button');
  await expect(page.getByTestId('servers-empty')).toBeVisible();
});

test('removing a connected server closes its terminal', async ({ page }) => {
  await open(page, 'open');
  await expect(screen(page)).toBeVisible();
  await pickFromMenu(page, 'remove');
  await press(page, 'server-remove-confirm-button');
  await expect(page.getByTestId('servers-empty')).toBeVisible();
  expect(await toasts(page)).toEqual([]);
});
