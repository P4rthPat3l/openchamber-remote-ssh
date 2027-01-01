import type { Locator, Page } from '@playwright/test';
import { copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, fill, row, setup, show, tab, test } from './fixtures.ts';

const SIZES = [
  [320, 568],
  [360, 740],
  [390, 844],
] as const;

/** A button test id may be on the button itself or on the kit span around it. */
async function tap(page: Page, testId: string) {
  const located = page.getByTestId(testId);
  const inner = located.getByRole('button');
  if ((await inner.count()) > 0) await inner.first().tap();
  else await located.tap();
}

async function sizeOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('the control is not visible');
  return box;
}

async function fontSize(locator: Locator) {
  return locator.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
}

/** No sideways scrolling, and no control outside the frame. */
async function expectFits(page: Page, width: number) {
  const layout = await page.evaluate((expected) => {
    const outside: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('button, input, select, textarea, [role="menuitem"], [role="option"], [role="tab"]')) {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (rect.width === 0 || rect.height === 0 || style.visibility === 'hidden' || style.display === 'none') continue;
      if (rect.right <= expected + 1 && rect.left >= -1) continue;
      if (element.closest('.xterm')) continue;
      const name = element.dataset.testid || element.getAttribute('aria-label') || element.textContent?.trim().slice(0, 30) || element.tagName;
      outside.push(`${name} ${Math.round(rect.left)}..${Math.round(rect.right)}`);
    }
    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      visualWidth: Math.round(window.visualViewport?.width ?? window.innerWidth),
      outside: outside.slice(0, 8),
    };
  }, width);
  expect(layout.innerWidth).toBeLessThanOrEqual(width);
  expect(layout.scrollWidth).toBeLessThanOrEqual(width);
  expect(layout.visualWidth).toBeLessThanOrEqual(width);
  expect(layout.outside).toEqual([]);
}

async function dialogInside(page: Page, testId: string, width: number, height: number) {
  const box = await sizeOf(page.getByTestId(testId));
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
}

async function longPress(page: Page, locator: Locator) {
  const point = await locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: point.x, clientY: point.y };
  await locator.dispatchEvent('pointerdown', { ...touch, button: 0, buttons: 1 });
  await page.waitForTimeout(600);
  await locator.dispatchEvent('pointerup', { ...touch, button: 0, buttons: 0 });
  return point;
}

/** Adds a server with a key and opens its terminal with taps. */
async function openPhone(page: Page, name: string) {
  const sshd = await setup(page);
  await page.goto('/');
  await tap(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(sshd.port), user: 'deploy', keyPath: sshd.keyPath, name });
  await tap(page, 'server-form-save-connect-button');
  await expect(page.getByTestId('server-trust')).toContainText('SHA256:');
  await tap(page, 'server-trust-confirm-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(page.getByTestId('terminal').locator('.xterm-rows')).toContainText('$');
  return sshd;
}

test('server list and form fit phones with touch-sized controls and fields', async ({ page }) => {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('16px');
    await expect(page.getByTestId('servers-empty')).toBeVisible();
    await expectFits(page, width);
    const add = page.getByTestId('servers-add-button').getByRole('button');
    expect((await sizeOf(add)).height).toBeCloseTo(36, 0);
    expect((await sizeOf(add)).x).toBeGreaterThanOrEqual(0);

    await tap(page, 'servers-add-button');
    await expect(page.getByTestId('server-form')).toBeVisible();
    await expectFits(page, width);
    for (const field of ['host', 'port', 'user', 'keyPath', 'name', 'folder']) {
      const input = page.getByTestId(`server-form-${field}-input`);
      expect((await sizeOf(input)).height).toBeCloseTo(40, 0);
      expect(await fontSize(input)).toBeGreaterThanOrEqual(16);
    }
    const select = page.getByTestId('server-form-jump-select');
    expect((await sizeOf(select)).height).toBeCloseTo(40, 0);
    expect(await fontSize(select)).toBeGreaterThanOrEqual(16);
    for (const label of await page.locator('.switch label').all()) {
      expect((await sizeOf(label)).height).toBeCloseTo(36, 0);
    }
    for (const id of ['server-form-back-button', 'server-form-key-browse-button', 'server-form-folder-browse-button']) {
      expect((await sizeOf(page.getByTestId(id))).height).toBeCloseTo(36, 0);
    }
    const keyInput = await sizeOf(page.getByTestId('server-form-keyPath-input'));
    const keyBrowse = await sizeOf(page.getByTestId('server-form-key-browse-button'));
    expect(keyBrowse.x).toBeGreaterThanOrEqual(keyInput.x);
    expect(keyBrowse.x + keyBrowse.width).toBeLessThanOrEqual(keyInput.x + keyInput.width);
    for (const id of ['server-form-save-button', 'server-form-save-connect-button']) {
      expect((await sizeOf(page.getByTestId(id).getByRole('button'))).height).toBeCloseTo(36, 0);
    }
    await tap(page, 'server-form-back-button');
    await expect(page.getByTestId('servers-empty')).toBeVisible();
  }

  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('/');
  await expectFits(page, 740);
  await tap(page, 'servers-add-button');
  await expectFits(page, 740);
});

test('a host suggestion fills the form from a tap', async ({ page }) => {
  const { port, keyPath, home } = await setup(page);
  copyFileSync(keyPath, join(home, '.ssh/shop key'));
  writeFileSync(join(home, '.ssh/config'), `Host shop\n  HostName 127.0.0.1\n  Port ${port}\n  User deploy\n  IdentityFile "~/.ssh/shop key"\n`);
  await page.goto('/');
  await tap(page, 'servers-add-button');
  await page.getByTestId('server-form-host-input').fill('sho');
  const suggestion = page.getByTestId('server-form-host-suggestion-shop');
  await expect(suggestion).toBeVisible();
  expect((await sizeOf(suggestion)).height).toBeGreaterThanOrEqual(44);
  expect(await fontSize(suggestion)).toBeGreaterThanOrEqual(16);
  await suggestion.tap();
  await expect(page.getByTestId('server-form-user-input')).toHaveValue('deploy');
  await expect(page.getByTestId('server-form-keyPath-input')).toHaveValue('~/.ssh/shop key');
  await expect(page.getByTestId('server-form-port-input')).toHaveValue(String(port));
});

test('the terminal has touch keys, search and fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openPhone(page, 'phone');
  const screen = page.getByTestId('terminal').locator('.xterm-rows');
  await expectFits(page, 320);
  await page.getByTestId('server-tabs-overview').tap();
  await expect(page.getByTestId('overview')).toBeVisible();
  await expectFits(page, 320);
  await page.getByTestId('server-tabs-terminal').tap();
  await expect(screen).toBeVisible();

  for (const id of ['server-back-button', 'server-menu-button', 'terminal-search-open-button', 'terminal-bookmark-folder-button', 'terminal-places-button', 'terminal-save-button', 'terminal-clear-button', 'terminal-zoom-out-button', 'terminal-zoom-in-button', 'terminal-zoom-reset-button']) {
    expect((await sizeOf(page.getByTestId(id))).height).toBeCloseTo(36, 0);
  }
  await tap(page, 'terminal-places-button');
  await expect(page.getByTestId('terminal-places-menu')).toBeVisible();
  await expect(page.getByTestId('terminal-places-empty')).toHaveText('No bookmarks yet.');
  await expectFits(page, 320);
  await tap(page, 'terminal-places-add-button');
  await expect(page.getByTestId('terminal-bookmark-path')).toBeVisible();
  await expectFits(page, 320);
  await dialogInside(page, 'terminal-bookmark-path', 320, 568);
  const bookmarkPath = page.getByTestId('terminal-bookmark-path-input');
  expect((await sizeOf(bookmarkPath)).height).toBeCloseTo(40, 0);
  expect(await fontSize(bookmarkPath)).toBeGreaterThanOrEqual(16);
  await tap(page, 'terminal-bookmark-path-cancel-button');
  await expect(page.getByTestId('terminal-bookmark-path')).toBeHidden();
  for (const key of ['escape', 'tab', 'ctrl', 'left', 'up', 'down', 'right']) {
    const button = page.getByTestId(`terminal-key-${key}-button`);
    await expect(button).toBeVisible();
    expect((await sizeOf(button)).height).toBeCloseTo(36, 0);
    expect((await sizeOf(button)).x).toBeGreaterThanOrEqual(0);
    expect((await sizeOf(button)).x + (await sizeOf(button)).width).toBeLessThanOrEqual(321);
  }

  await page.getByTestId('terminal').tap();
  await page.keyboard.type('echo phone-$((40+2))');
  await page.keyboard.press('Enter');
  await expect(screen).toContainText('phone-42');

  // A tapped Ctrl latches onto the next typed letter, so the soft keyboard can send Ctrl+C.
  await page.keyboard.type('sleep 5');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  await tap(page, 'terminal-key-ctrl-button');
  await expect(page.getByTestId('terminal-key-ctrl-button')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('terminal-input')).toBeFocused();
  await page.keyboard.press('c');
  await expect(page.getByTestId('terminal-key-ctrl-button')).toHaveAttribute('aria-pressed', 'false');
  await expect(screen).toContainText('^C');
  await page.keyboard.type('echo after-$((1+1))');
  await page.keyboard.press('Enter');
  await expect(screen).toContainText('after-2');

  // The arrow key sends to the shell and keeps the keyboard focus in the terminal.
  await page.keyboard.type('echo recalled-$((2+2))');
  await page.keyboard.press('Enter');
  await expect(screen).toContainText('recalled-4');
  await tap(page, 'terminal-key-up-button');
  await expect(page.getByTestId('terminal-input')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await screen.innerText()).split('\n').filter((line) => line.trim() === 'recalled-4').length).toBe(2);

  await tap(page, 'terminal-search-open-button');
  const search = page.getByTestId('terminal-search');
  await expect(search).toBeVisible();
  await expectFits(page, 320);
  const input = page.getByTestId('terminal-search-input');
  await expect(input).toBeFocused();
  expect((await sizeOf(input)).height).toBeCloseTo(40, 0);
  expect(await fontSize(input)).toBeGreaterThanOrEqual(16);
  await input.fill('recalled-4');
  await expect(page.getByTestId('terminal-search-count')).toContainText('of 2');
  await tap(page, 'terminal-search-next-button');
  await tap(page, 'terminal-search-close-button');
  await expect(search).toBeHidden();
  await expect(page.getByTestId('terminal-input')).toBeFocused();
});

test('files browse, read, upload and download panels fit a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openPhone(page, 'files-phone');
  await expectFits(page, 320);
  await tab(page, 'files').tap();
  const path = page.getByTestId('files-path-input');
  await expect(path).toHaveValue('/home/deploy');

  // The folder bar puts its actions on their own row on a phone.
  expect((await sizeOf(path)).height).toBeCloseTo(40, 0);
  expect(await fontSize(path)).toBeGreaterThanOrEqual(16);
  for (const id of ['files-up-button', 'files-refresh-button', 'files-bookmark-folder-button', 'files-places-button', 'files-new-file-button', 'files-new-folder-button', 'files-upload-button']) {
    expect((await sizeOf(page.getByTestId(id))).height).toBeCloseTo(36, 0);
  }
  await expectFits(page, 320);

  await show(page, '/srv/files');
  await expect(row(page, 'notes.txt')).toBeVisible();
  const filter = page.getByTestId('files-filter-input');
  expect((await sizeOf(filter)).height).toBeCloseTo(40, 0);
  expect(await fontSize(filter)).toBeGreaterThanOrEqual(16);
  expect((await sizeOf(row(page, 'notes.txt'))).height).toBeCloseTo(44, 0);
  const notesLine = page.locator('.file-line').filter({ has: page.getByText('notes.txt', { exact: true }) });
  const notesMenu = notesLine.locator('[data-testid^="files-row-menu-button-"]');
  expect((await sizeOf(notesMenu)).height).toBeCloseTo(36, 0);
  await expectFits(page, 320);
  expect((await sizeOf(page.getByTestId('files-path-input'))).width).toBeGreaterThanOrEqual(150);

  // Long names stay inside the list beside the download and menu buttons.
  const longRow = page.locator('.file-line').filter({ has: page.getByText('long.log', { exact: true }) });
  await expect(longRow).toBeVisible();
  const rowBox = await sizeOf(longRow);
  expect(rowBox.x + rowBox.width).toBeLessThanOrEqual(321);

  await row(page, 'sub').tap();
  await expect(path).toHaveValue('/srv/files/sub');
  await tap(page, 'files-up-button');
  await expect(path).toHaveValue('/srv/files');

  await row(page, 'notes.txt').tap();
  const editor = page.getByTestId('file-editor-input');
  await expect(editor).toBeVisible();
  expect((await sizeOf(editor)).height).toBeGreaterThan(100);
  expect(await fontSize(editor)).toBeGreaterThanOrEqual(16);
  await expectFits(page, 320);
  await tap(page, 'file-back-button');
  await expect(editor).toBeHidden();

  // Rename and delete dialogs fit, and their name fields use 16 px text.
  await notesMenu.tap();
  const fileMenu = page.getByTestId('files-menu');
  await expect(fileMenu).toBeVisible();
  await expectFits(page, 320);
  for (const option of await fileMenu.getByRole('menuitem').all()) {
    expect((await sizeOf(option)).height).toBeCloseTo(44, 0);
  }
  await tap(page, 'files-menu-rename-button');
  const rename = page.getByTestId('files-rename');
  await expect(rename).toBeVisible();
  await dialogInside(page, 'files-rename', 320, 568);
  const nameInput = page.getByTestId('files-rename-name-input');
  expect((await sizeOf(nameInput)).height).toBeCloseTo(40, 0);
  expect(await fontSize(nameInput)).toBeGreaterThanOrEqual(16);
  await tap(page, 'files-rename-cancel-button');

  await notesMenu.tap();
  await tap(page, 'files-menu-delete-button');
  await expect(page.getByTestId('files-delete')).toBeVisible();
  await dialogInside(page, 'files-delete', 320, 568);
  await tap(page, 'files-delete-cancel-button');

  // Download opens the folder chooser on the computer that runs OpenChamber.
  await notesMenu.tap();
  await tap(page, 'files-menu-download-button');
  const save = page.getByTestId('save');
  await expect(save).toBeVisible();
  await expect(save).toContainText('Choose a folder on the computer that runs OpenChamber.');
  await expectFits(page, 320);
  await dialogInside(page, 'save', 320, 568);
  for (const id of ['save-downloads-button', 'save-cancel-button', 'save-confirm-button']) {
    const button = page.getByTestId(id).getByRole('button');
    expect((await sizeOf(button)).height).toBeCloseTo(36, 0);
  }
  const folder = page.getByTestId('save-folder-0');
  if (await folder.isVisible()) expect((await sizeOf(folder)).height).toBeCloseTo(44, 0);
  await tap(page, 'save-cancel-button');

  // Upload from the phone's file picker.
  await tab(page, 'terminal').tap();
  await page.getByTestId('terminal').tap();
  await page.keyboard.type('rm -rf /tmp/phone-up; mkdir /tmp/phone-up; echo made-up-$((40+2))');
  await page.keyboard.press('Enter');
  await expect(screenOf(page)).toContainText('made-up-42');
  await tab(page, 'files').tap();
  await show(page, '/tmp/phone-up');
  await expect(page.getByTestId('files-empty')).toBeVisible();
  await page.getByTestId('files-upload-button-input').setInputFiles({ name: 'from-phone.txt', mimeType: 'text/plain', buffer: Buffer.from('phone') });
  await expect(page.getByTestId('transfer-bar')).toContainText('Uploaded from-phone.txt');
  await expect(row(page, 'from-phone.txt')).toBeVisible();
  await expectFits(page, 320);
  expect((await sizeOf(page.getByTestId('transfer-bar-dismiss-button'))).height).toBeCloseTo(36, 0);
  await tap(page, 'transfer-bar-dismiss-button');
  await expect(page.getByTestId('transfer-bar')).toBeHidden();
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
});

function screenOf(page: Page) {
  return page.getByTestId('terminal').locator('.xterm-rows');
}

test('a held tap opens server and file menus without opening the row', async ({ page }) => {
  await openPhone(page, 'held');
  await tab(page, 'files').tap();
  const path = page.getByTestId('files-path-input');
  await expect(path).toHaveValue('/home/deploy');
  await show(page, '/srv/files');
  const fileRow = page.locator('.file-row').filter({ hasText: 'notes.txt' });
  await expect(fileRow).toBeVisible();
  const point = await longPress(page, fileRow);
  // A browser fires a click after lifting the finger; it must not also open the file.
  await fileRow.dispatchEvent('click', { button: 0, clientX: point.x, clientY: point.y });
  await expect(page.getByTestId('files-menu')).toBeVisible();
  await expect(page.getByTestId('file-reader')).toBeHidden();
  await page.getByTestId('files-menu-copy-button').tap();
  await expect.poll(() => page.evaluate(() => window.harness.clipboard)).toEqual(['/srv/files/notes.txt']);
  await expect(page.getByTestId('files-menu')).toBeHidden();

  await fileRow.tap();
  await expect(page.getByTestId('file-reader')).toBeVisible();
  await tap(page, 'file-back-button');

  await tap(page, 'server-back-button');
  const serverRow = page.locator('.server-open').filter({ hasText: 'held' });
  await expect(serverRow).toBeVisible();
  const serverPoint = await longPress(page, serverRow);
  await serverRow.dispatchEvent('click', { button: 0, clientX: serverPoint.x, clientY: serverPoint.y });
  const menu = page.getByTestId('server-menu');
  await expect(menu).toBeVisible();
  await expect(page.getByTestId('server')).toBeHidden();
  await expectFits(page, 360);
  for (const option of await menu.getByRole('menuitem').all()) {
    expect((await sizeOf(option)).height).toBeCloseTo(44, 0);
  }
  await page.getByTestId('server-menu-edit-button').tap();
  await expect(page.getByTestId('server-form')).toBeVisible();
  await tap(page, 'server-form-back-button');
  await serverRow.tap();
  await expect(page.getByTestId('terminal')).toBeVisible();
});

test('phone dialogs for trust, folder and key picking, and removal fit a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await tap(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'dialogs', folder: '/srv/files' });
  await tap(page, 'server-form-save-connect-button');
  const trust = page.getByTestId('server-trust');
  await expect(trust).toBeVisible();
  await expectFits(page, 320);
  await dialogInside(page, 'server-trust', 320, 568);
  const dialog = await sizeOf(trust);
  const fingerprint = await sizeOf(trust.locator('code'));
  expect(fingerprint.x + fingerprint.width).toBeLessThanOrEqual(dialog.x + dialog.width + 1);
  for (const id of ['server-trust-cancel-button', 'server-trust-confirm-button']) {
    expect((await sizeOf(page.getByTestId(id).getByRole('button'))).height).toBeCloseTo(36, 0);
  }
  await tap(page, 'server-trust-confirm-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');

  await tap(page, 'server-menu-button');
  await tap(page, 'server-menu-remove-button');
  const remove = page.getByTestId('server-remove');
  await expect(remove).toBeVisible();
  await dialogInside(page, 'server-remove', 320, 568);
  await expectFits(page, 320);
  await tap(page, 'server-remove-cancel-button');

  await tap(page, 'server-menu-button');
  await tap(page, 'server-menu-edit-button');
  await tap(page, 'server-form-folder-browse-button');
  const picker = page.getByTestId('server-form-folder-picker');
  await expect(picker).toBeVisible();
  await expectFits(page, 320);
  await dialogInside(page, 'server-form-folder-picker', 320, 568);
  for (const id of ['folder-picker-home-button', 'folder-picker-up-button', 'server-form-folder-picker-cancel-button', 'server-form-folder-picker-confirm-button']) {
    expect((await sizeOf(page.getByTestId(id))).height).toBeCloseTo(36, 0);
  }
  const folder = page.getByTestId('folder-picker-folder-0');
  if (await folder.isVisible()) expect((await sizeOf(folder)).height).toBeCloseTo(44, 0);
  await tap(page, 'server-form-folder-picker-cancel-button');
  await tap(page, 'server-form-key-browse-button');
  const keyPicker = page.getByTestId('server-form-key-picker');
  await expect(keyPicker).toBeVisible();
  await expectFits(page, 320);
  await dialogInside(page, 'server-form-key-picker', 320, 568);
  await tap(page, 'key-picker-home-button');
  await expect(keyPicker.getByTestId('key-picker-path')).toHaveText('~');
  for (const id of ['key-picker-home-button', 'key-picker-ssh-button', 'key-picker-up-button', 'server-form-key-picker-cancel-button', 'server-form-key-picker-confirm-button']) {
    expect((await sizeOf(page.getByTestId(id))).height).toBeCloseTo(36, 0);
  }
  const sshKeyFolder = keyPicker.getByRole('button', { name: '.ssh', exact: true });
  await expect(sshKeyFolder).toBeVisible();
  expect((await sizeOf(sshKeyFolder)).height).toBeCloseTo(44, 0);
  await tap(page, 'server-form-key-picker-cancel-button');
  await expect(keyPicker).toBeHidden();
  await tap(page, 'server-form-back-button');
  await expect(page.getByTestId('servers')).toBeVisible();
});

test('a phone runs Remote SSH inside the sandboxed host frame', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  const saved = await (
    await page.request.post('/service/server/save', {
      data: { id: 'framed', name: 'framed', host: '127.0.0.1', port, user: 'deploy', auth: 'key', keyPath, folder: '', jumpId: null, directory: null, probe: null, secret: { kind: 'keep' } },
    })
  ).json();
  expect(saved.status).toBe(200);
  await page.goto('/framed');
  const frame = page.frameLocator('iframe');
  const rowInFrame = frame.getByTestId('servers-row-framed');
  await expect(rowInFrame).toBeVisible();
  const iframe = await sizeOf(page.locator('iframe'));
  expect(iframe.width).toBe(360);
  expect(iframe.height).toBe(740);
  const hostMatch = await frame.locator('html').evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    coarse: window.matchMedia('(pointer: coarse)').matches,
    noHover: window.matchMedia('(hover: none)').matches,
    fontSize: getComputedStyle(document.documentElement).fontSize,
  }));
  expect(hostMatch.innerWidth).toBe(360);
  expect(hostMatch.scrollWidth).toBeLessThanOrEqual(360);
  expect(hostMatch.coarse).toBe(true);
  expect(hostMatch.noHover).toBe(true);
  expect(hostMatch.fontSize).toBe('16px');
  expect((await sizeOf(rowInFrame)).height).toBeGreaterThanOrEqual(44);

  await rowInFrame.tap();
  await expect(frame.getByTestId('server-trust')).toContainText('SHA256:');
  await frame.getByTestId('server-trust-confirm-button').getByRole('button').tap();
  await expect(frame.getByTestId('server-status')).toHaveText('Connected');
  await expect(frame.getByTestId('terminal').locator('.xterm-rows')).toContainText('$');
  await frame.getByTestId('terminal').tap();
  await page.keyboard.type('echo framed-$((40+2))');
  await page.keyboard.press('Enter');
  await expect(frame.getByTestId('terminal').locator('.xterm-rows')).toContainText('framed-42');
  await expect(frame.getByTestId('terminal-search-open-button')).toBeVisible();
  await frame.getByTestId('server-tabs-files').tap();
  await expect(frame.getByTestId('files-path-input')).toHaveValue('/home/deploy');
});

