import type { Page } from '@playwright/test';
import { expect, path, row, screen, setup, show, tab, test } from './fixtures.ts';

/** Whether something shows where the focus is. A hidden radio button shows it on its label. */
const hasRing = (page: Page) =>
  page.evaluate(() => {
    const focused = document.activeElement;
    if (!focused) return false;
    const shown = getComputedStyle(focused).opacity === '0' ? (focused.closest('label') ?? focused) : focused;
    const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(shown);
    return (outlineStyle !== 'none' && outlineWidth !== '0px') || boxShadow !== 'none';
  });

/** Presses Tab until the focus is on the control, and checks that it can be seen there. */
async function tabTo(page: Page, testId: string, key: 'Tab' | 'Shift+Tab' = 'Tab') {
  const target = page.getByTestId(testId);
  for (let presses = 0; presses < 40; presses += 1) {
    if (await target.evaluate((element) => element.contains(document.activeElement))) {
      expect(await hasRing(page), `focus ring on ${testId}`).toBe(true);
      return;
    }
    await page.keyboard.press(key);
  }
  throw new Error(`Tab does not reach ${testId}`);
}

async function command(page: Page, line: string) {
  await page.keyboard.type(`${line}; echo done-$((40+2))`);
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('done-42');
}

test('add a server, connect, open, rename and delete a file with the keyboard only', async ({ page }) => {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await tabTo(page, 'servers-add-button');
  await page.keyboard.press('Enter');
  for (const [field, value] of Object.entries({ host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name: 'keys' })) {
    // The fields stand in another order than this list.
    await page.getByTestId('server-form-back-button').focus();
    await tabTo(page, `server-form-${field}-input`);
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type(value);
  }
  await tabTo(page, 'server-form-save-connect-button');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-trust')).toContainText('SHA256:');
  await tabTo(page, 'server-trust-confirm-button');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('$');

  await command(page, 'rm -rf /tmp/keys; mkdir /tmp/keys; printf hello > /tmp/keys/notes.txt; printf x > /tmp/keys/other');
  await page.keyboard.press('Control+Shift+ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'files')).toBeFocused();
  expect(await hasRing(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(path(page)).toHaveValue('/home/deploy');
  await tabTo(page, 'files-path-input');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('/tmp/keys');
  await page.keyboard.press('Enter');
  await expect(row(page, 'notes.txt')).toBeVisible();

  await tabTo(page, 'files-row-0');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('file-editor-input')).toHaveValue('hello');
  await expect(page.getByTestId('file-back-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('files-row-0')).toBeFocused();

  // Through the row's menu, which gives the focus back.
  await tabTo(page, 'files-row-menu-button-0');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('files-menu-rename-button')).toBeFocused();
  expect(await hasRing(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('files-row-menu-button-0')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('files-rename-name-input')).toBeFocused();
  expect(await hasRing(page)).toBe(true);
  // The ending is not selected, so it stays.
  await page.keyboard.type('zzz');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('files-rename')).toBeHidden();
  // The focus follows the file to its new place.
  await expect(page.getByTestId('files-row-1')).toBeFocused();
  await expect(page.getByTestId('files-row-1')).toContainText('zzz.txt');
  expect(await hasRing(page)).toBe(true);

  await page.keyboard.press('Delete');
  await expect(page.getByTestId('files-delete')).toContainText('Delete zzz.txt?');
  await tabTo(page, 'files-delete-cancel-button');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('files-delete')).toBeHidden();
  await expect(page.getByTestId('files-row-1')).toBeFocused();
  await page.keyboard.press('Delete');
  await tabTo(page, 'files-delete-confirm-button');
  await page.keyboard.press('Enter');
  await expect(row(page, 'zzz.txt')).toBeHidden();
  await expect(page.getByTestId('transfer-bar')).toContainText('Deleted zzz.txt');
  await expect(page.getByTestId('files-row-0')).toBeFocused();
  await tabTo(page, 'transfer-bar-dismiss-button');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('transfer-bar')).toBeHidden();

  // A new folder, by keyboard too.
  await tabTo(page, 'files-new-folder-button', 'Shift+Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.type('made');
  await page.keyboard.press('Enter');
  await expect(row(page, 'made')).toBeFocused();
  await show(page, '/tmp/keys');
});
