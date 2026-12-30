import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, fill, firstFiles, open, pickFromMenu, press, screen, setup, test, toasts, trust } from './fixtures.ts';

const PASSWORD = 'correct horse';
const BUILD_ERROR = 'Could not build an SSH command for these server details.';
const fileRow = (page: Page, name: string) => page.locator('.file-row').filter({ has: page.getByText(name, { exact: true }) });

type WireServer = {
  id: string;
  name: string;
  host: string;
  port: number;
  user: string;
  auth: string;
  keyPath: string;
  folder: string;
  jumpId: string | null;
  hasSecret: boolean;
  trust: { type: string; fingerprint: string; at: number } | null;
  connection: { status: string; [key: string]: unknown };
  jump: WireServer | null;
};

async function stateAt(page: Page, directory: string | null) {
  const response = await page.request.post('/service/state', { data: { directory } });
  const answer = (await response.json()) as { body: string };
  return JSON.parse(answer.body) as { servers: WireServer[] };
}

async function serverNamed(page: Page, name: string, directory: string | null = null) {
  const found = (await stateAt(page, directory)).servers.find((server) => server.name === name);
  if (!found) throw new Error(`no server ${name}`);
  return found;
}

async function apiPost(page: Page, path: string, data: unknown) {
  const response = await page.request.post(`/service${path}`, { data });
  const answer = (await response.json()) as { status: number };
  return { status: answer.status };
}

const apiSave = (page: Page, fields: Record<string, unknown>) =>
  apiPost(page, '/server/save', {
    name: '',
    host: '127.0.0.1',
    port: 22,
    user: 'deploy',
    auth: 'key',
    keyPath: '',
    folder: '',
    directory: null,
    secret: { kind: 'keep' },
    ...fields,
  });

async function waitServer(page: Page, name: string, directory: string | null, isDone: (server: WireServer) => boolean) {
  for (let start = Date.now(); ; ) {
    const server = (await stateAt(page, directory)).servers.find((candidate) => candidate.name === name);
    if (server && isDone(server)) return server;
    if (Date.now() - start > 10_000) throw new Error(`${name} did not reach the expected state: ${JSON.stringify(server)}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

async function openAddForm(page: Page) {
  await expect(page.getByTestId('servers-empty').or(page.getByTestId('servers'))).toBeVisible();
  if (await page.getByTestId('servers-add-button').count()) await press(page, 'servers-add-button');
  else await page.getByTestId('servers-all-add-button').click();
  await expect(page.getByTestId('server-form')).toBeVisible();
}

async function addKeyJump(page: Page, name: string, port: number, keyPath: string) {
  await page.goto('/');
  await openAddForm(page);
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
  await pickFromMenu(page, 'disconnect');
  await page.getByTestId('server-back-button').click();
  await expect(page.getByTestId('servers')).toBeVisible();
}

async function addPasswordJump(page: Page, name: string, port: number) {
  await page.goto('/');
  await openAddForm(page);
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'admin', name });
  await page.getByTestId('server-form-auth-password').check();
  const saveBox = page.getByTestId('server-form-secret-save-checkbox').getByRole('checkbox');
  if (await saveBox.isChecked()) await saveBox.uncheck();
  await fill(page, { secret: PASSWORD });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
  await pickFromMenu(page, 'disconnect');
  await page.getByTestId('server-back-button').click();
  await expect(page.getByTestId('servers')).toBeVisible();
}

const copyFromList = async (page: Page, name: string) => {
  const listRow = page.getByTestId('servers-all-group').locator('.server-row').filter({ hasText: name });
  await listRow.click({ button: 'right' });
  await page.getByTestId('server-menu-copy-button').click();
};

test('a saved jump is chosen, used through the jump, and copied with -J', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'untrusted-jump' });
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('servers')).toBeVisible();
  await addKeyJump(page, 'jump-one', port, keyPath);
  const jump = await serverNamed(page, 'jump-one');
  const untrusted = await serverNamed(page, 'untrusted-jump');

  await page.goto('/');
  await openAddForm(page);
  const select = page.getByTestId('server-form-jump-select');
  await expect(select.locator(`option[value="${jump.id}"]`)).toContainText('jump-one');
  const badOption = select.locator(`option[value="${untrusted.id}"]`);
  await expect(badOption).toContainText('(not trusted yet)');
  expect(await badOption.isDisabled()).toBe(true);
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'through' });
  await select.selectOption(jump.id);
  await press(page, 'server-form-save-connect-button');
  await trust(page);
  await expect(screen(page)).toContainText('$');
  expect((await serverNamed(page, 'jump-one')).connection.status).toBe('idle');
  const target = await serverNamed(page, 'through');
  const editedTarget = await apiSave(page, { id: target.id, name: 'through', host: 'localhost', port, user: 'deploy', auth: 'key', keyPath, folder: '', jumpId: jump.id, directory: null, secret: { kind: 'keep' } });
  expect(editedTarget.status).toBe(200);
  await expect.poll(async () => (await serverNamed(page, 'through')).host).toBe('localhost');
  await page.waitForTimeout(150);

  await pickFromMenu(page, 'copy');
  const command = (await page.evaluate(() => window.harness.clipboard)).at(-1) ?? '';
  expect(command).toContain(`-J deploy@127.0.0.1:${port}`);
  expect(command).toContain('-- deploy@localhost');
  const parsed = spawnSync('sh', ['-c', command.replace(/^ssh /, 'ssh -G -F /dev/null ')], { encoding: 'utf8' });
  expect(parsed.status).toBe(0);
  expect(parsed.stdout).toContain('hostname localhost');
  expect(parsed.stdout).toContain(`proxyjump deploy@[127.0.0.1]:${port}`);

  const refreshed = page.waitForResponse((response) => response.url().includes('/service/state'));
  const edited = await apiSave(page, { id: jump.id, name: 'jump-one', port, user: 'bad,user', auth: 'key', keyPath, folder: '', directory: null, secret: { kind: 'keep' } });
  expect(edited.status).toBe(200);
  await expect.poll(async () => (await serverNamed(page, 'through')).jump?.user).toBe('bad,user');
  await refreshed.catch(() => {});
  await page.waitForTimeout(100);
  const clipboardBefore = (await page.evaluate(() => window.harness.clipboard)).length;
  await pickFromMenu(page, 'copy');
  await expect.poll(async () => (await toasts(page)).includes(BUILD_ERROR)).toBe(true);
  expect((await page.evaluate(() => window.harness.clipboard)).length).toBe(clipboardBefore);
});

test('Copy SSH command accepts bare and bracketed IPv6 and refuses other punctuation', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  for (const [name, host] of [
    ['ipv6-bare', '2001:db8::1'],
    ['ipv6-bracket', '[2001:db8::1]'],
  ] as const) {
    await openAddForm(page);
    await fill(page, { host, port: String(port), user: 'deploy', keyPath, name });
    await press(page, 'server-form-save-button');
    await expect(page.getByTestId('servers')).toBeVisible();
    await copyFromList(page, name);
    const command = (await page.evaluate(() => window.harness.clipboard)).at(-1) ?? '';
    expect(command).toContain('deploy@2001:db8::1');
    expect(command).not.toContain('[2001:db8::1]');
    const parsed = spawnSync('sh', ['-c', command.replace(/^ssh /, 'ssh -G -F /dev/null ')], { encoding: 'utf8' });
    expect(parsed.status).toBe(0);
    expect(parsed.stdout).toContain('hostname 2001:db8::1');
    expect(parsed.stdout).toContain(`port ${port}`);
  }

  await openAddForm(page);
  await fill(page, { host: 'bad,host', port: String(port), user: 'deploy', keyPath, name: 'bad-host' });
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('servers')).toBeVisible();
  const before = (await page.evaluate(() => window.harness.clipboard)).length;
  await copyFromList(page, 'bad-host');
  await expect.poll(async () => (await toasts(page)).includes(BUILD_ERROR)).toBe(true);
  expect((await page.evaluate(() => window.harness.clipboard)).length).toBe(before);
});

test('Test connection through a jump asks for its password, reuses it for Browse, and an edit resets it', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await addPasswordJump(page, 'jump-pass-ui', port);
  const jump = await serverNamed(page, 'jump-pass-ui');
  expect(jump.hasSecret).toBe(false);

  await page.goto('/');
  await openAddForm(page);
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'target-pass' });
  await page.getByTestId('server-form-jump-select').selectOption(jump.id);
  await press(page, 'server-form-test-button');
  const jumpDialog = page.getByTestId('server-form-jump-secret');
  await expect(jumpDialog).toBeVisible();
  await expect(jumpDialog).toContainText('Password for jump host jump-pass-ui');
  await expect(jumpDialog).toContainText('Signing in as admin on 127.0.0.1');
  await expect(jumpDialog.locator('input[type="checkbox"]')).toHaveCount(0);
  await page.getByTestId('server-form-jump-secret-input').fill('wrong');
  await press(page, 'server-form-jump-secret-confirm-button');
  await expect(page.getByTestId('server-form-jump-secret-error')).toContainText('did not accept');
  await page.getByTestId('server-form-jump-secret-input').fill(PASSWORD);
  await press(page, 'server-form-jump-secret-confirm-button');
  await expect(page.getByTestId('server-form-trust')).toBeVisible();
  await press(page, 'server-form-trust-confirm-button');
  await expect(page.getByTestId('server-form-test-result')).toHaveText('Connected to 127.0.0.1 as deploy.');
  expect((await serverNamed(page, 'jump-pass-ui')).hasSecret).toBe(false);

  await page.getByTestId('server-form-folder-browse-button').click();
  await expect(page.getByTestId('server-form-folder-picker')).toBeVisible();
  await expect(page.getByTestId('server-form-jump-secret')).toBeHidden();
  await press(page, 'server-form-folder-picker-cancel-button');
  await expect(page.getByTestId('server-form-folder-picker')).toBeHidden();

  const edited = await apiSave(page, { id: jump.id, name: 'jump-pass-ui', port, user: 'deploy', auth: 'password', keyPath: '', folder: '', directory: null, secret: { kind: 'forget' } });
  expect(edited.status).toBe(200);
  await expect(page.getByTestId('server-form-test-result')).toBeHidden({ timeout: 15_000 });
  await press(page, 'server-form-test-button');
  await expect(page.getByTestId('server-form-jump-secret')).toBeVisible();
  await press(page, 'server-form-jump-secret-cancel-button');
  await expect(page.getByTestId('server-form-jump-secret')).toBeHidden();
  await expect(page.getByTestId('server-form-save-button').getByRole('button')).toBeEnabled();
});

test('a hidden saved jump stays visible in Edit server', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  const hiddenDir = mkdtempSync(join(tmpdir(), 'remote-ssh-hidden-'));
  const targetDirectory = process.cwd();
  try {
    const savedJump = await apiSave(page, { id: 'hidden-jump', name: 'hidden-jump', host: '127.0.0.1', port, user: 'deploy', auth: 'key', keyPath, folder: '', directory: hiddenDir, secret: { kind: 'forget' } });
    expect(savedJump.status).toBe(200);
    await apiPost(page, '/connect', { id: 'hidden-jump', secret: null });
    const trusted = await waitServer(page, 'hidden-jump', hiddenDir, (server) => server.connection.status === 'trust');
    await apiPost(page, '/trust', { id: 'hidden-jump', fingerprint: String(trusted.connection.fingerprint) });
    await waitServer(page, 'hidden-jump', hiddenDir, (server) => server.connection.status === 'connected');
    await apiPost(page, '/disconnect', { id: 'hidden-jump' });
    const savedTarget = await apiSave(page, { id: 'visible-target', name: 'visible-target', host: '127.0.0.1', port, user: 'deploy', auth: 'key', keyPath, folder: '', jumpId: 'hidden-jump', directory: targetDirectory, secret: { kind: 'forget' } });
    expect(savedTarget.status).toBe(200);

    await page.goto(`/?dir=${encodeURIComponent(targetDirectory)}`);
    await expect(page.getByTestId('servers-project-group')).toContainText('visible-target');
    await expect(page.getByTestId('servers-project-group')).not.toContainText('hidden-jump');
    await page.getByTestId('servers-row-visible-target').click({ button: 'right' });
    await page.getByTestId('server-menu-edit-button').click();
    const select = page.getByTestId('server-form-jump-select');
    await expect(select).toHaveValue('hidden-jump');
    await expect(select.locator('option[value="hidden-jump"]')).toContainText('hidden-jump');
  } finally {
    await apiPost(page, '/server/remove', { id: 'visible-target' });
    await apiPost(page, '/server/remove', { id: 'hidden-jump' });
    rmSync(hiddenDir, { recursive: true, force: true });
  }
});

test('a jump prompt has no Save box and a wrong target password keeps Save unticked', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await addPasswordJump(page, 'jump-password-ui', port);
  const jump = await serverNamed(page, 'jump-password-ui');

  await page.goto('/');
  await openAddForm(page);
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'target-ui' });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
  await pickFromMenu(page, 'disconnect');
  await page.getByTestId('server-back-button').click();
  const target = await serverNamed(page, 'target-ui');
  const edited = await apiSave(page, { id: target.id, name: 'target-ui', host: '127.0.0.1', port, user: 'admin', auth: 'password', keyPath: '', folder: '', jumpId: jump.id, directory: null, secret: { kind: 'set', value: 'wrong' } });
  expect(edited.status).toBe(200);

  await page.goto('/');
  await page.getByTestId(`servers-row-${target.id}`).click();
  const jumpPrompt = page.getByTestId('server-secret');
  await expect(jumpPrompt).toContainText('Password for jump host jump-password-ui');
  await expect(page.getByTestId('server-secret-value-save-checkbox')).toHaveCount(0);
  await page.getByTestId('server-secret-value-input').fill(PASSWORD);
  await press(page, 'server-secret-confirm-button');

  const targetPrompt = page.getByTestId('server-secret');
  await expect(targetPrompt).toContainText('Password for target-ui', { timeout: 10_000 });
  const saveBox = page.getByTestId('server-secret-value-save-checkbox').getByRole('checkbox');
  await expect(saveBox).toBeChecked();
  await saveBox.uncheck();
  await page.getByTestId('server-secret-value-input').fill('not the password');
  await press(page, 'server-secret-confirm-button');
  await expect(page.getByTestId('server-secret-value-error')).toContainText('did not accept');
  await expect(page.getByTestId('server-secret-value-save-checkbox').getByRole('checkbox')).not.toBeChecked();
  await page.getByTestId('server-secret-value-input').fill(PASSWORD);
  await press(page, 'server-secret-confirm-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected', { timeout: 10_000 });
  await expect(screen(page)).toContainText('$');
  expect((await serverNamed(page, 'target-ui')).hasSecret).toBe(false);
  expect((await serverNamed(page, 'jump-password-ui')).hasSecret).toBe(false);
});

test('removing a jump host in use keeps the server view and its unsaved file open', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await open(page, 'target-remove');
  await page.keyboard.type(`mkdir -p /tmp/jump-remove && printf 'old' > /tmp/jump-remove/a.txt && echo made-remove-1\r`);
  await expect(screen(page)).toContainText('made-remove-1', { timeout: 10_000 });
  await firstFiles(page);
  const folder = page.getByTestId('files-path-input');
  await folder.fill('/tmp/jump-remove');
  await folder.press('Enter');
  await expect(folder).toHaveValue('/tmp/jump-remove');
  await fileRow(page, 'a.txt').click();
  const editor = page.getByTestId('file-editor-input');
  await editor.fill('changed');
  await expect(page.getByTestId('file-status')).toHaveText('Unsaved changes');

  const target = await serverNamed(page, 'target-remove');
  const dependent = await apiSave(page, { id: 'dependent-remove', name: 'dependent-remove', host: '127.0.0.1', port, user: 'deploy', auth: 'key', keyPath, folder: '', jumpId: target.id, directory: null, secret: { kind: 'forget' } });
  expect(dependent.status).toBe(200);

  await pickFromMenu(page, 'remove');
  await press(page, 'server-remove-confirm-button');
  await expect.poll(async () => (await toasts(page)).includes('This server is used as a jump host by dependent-remove. Change their Jump host first.')).toBe(true);
  await expect(page.getByTestId('server')).toBeVisible();
  await expect(editor).toHaveValue('changed');
  expect((await serverNamed(page, 'target-remove')).id).toBe(target.id);

  const cleared = await apiSave(page, { id: 'dependent-remove', name: 'dependent-remove', host: '127.0.0.1', port, user: 'deploy', auth: 'key', keyPath, folder: '', jumpId: null, directory: null, secret: { kind: 'keep' } });
  expect(cleared.status).toBe(200);
  await pickFromMenu(page, 'remove');
  await press(page, 'server-remove-confirm-button');
  await expect(page.getByTestId('servers')).toBeVisible();
  const remaining = (await stateAt(page, null)).servers.map(({ id }) => id);
  expect(remaining).not.toContain(target.id);
});
