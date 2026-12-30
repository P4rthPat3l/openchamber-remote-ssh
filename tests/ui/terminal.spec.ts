import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, fill, open, pickFromMenu, press, screen, setup, test, toasts } from './fixtures.ts';

const type = async (page: Page, text: string) => {
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
};

test('add a server, trust it, and work in its terminal', async ({ page }) => {
  await open(page, 'work');
  // The terminal has the focus at once.
  await type(page, 'echo typed-$((40+2))');
  await expect(screen(page)).toContainText('typed-42');
  // The last column stands clear of the scrollbar, which is 8 px wide.
  const [view, text] = await Promise.all([page.getByTestId('terminal').boundingBox(), screen(page).boundingBox()]);
  expect((view?.x ?? 0) + (view?.width ?? 0) - (text?.x ?? 0) - (text?.width ?? 0)).toBeGreaterThanOrEqual(8);
  await type(page, 'exit');
  await expect(page.getByTestId('server-ended')).toContainText('Session ended');
  await expect(screen(page)).toContainText('typed-42');
  // Coming back to an ended session only shows it. Connecting again is asked for.
  await page.getByTestId('server-back-button').click();
  await page.getByText('work', { exact: true }).click();
  await expect(page.getByTestId('server-ended')).toBeVisible();
  await expect(screen(page)).toContainText('typed-42');
  await press(page, 'server-reconnect-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(screen(page)).not.toContainText('typed-42');
  await pickFromMenu(page, 'disconnect');
  await expect(page.getByTestId('server-idle')).toBeVisible();
  expect(await toasts(page)).toEqual([]);
});

test('a reload shows the same terminal and types nothing into it', async ({ page }) => {
  await open(page, 'reload');
  // Both programs ask the terminal something, and got their answers then.
  await type(page, `read -s -d R -p $'\\033[6n' answer; echo asked-$((1+1))`);
  await expect(screen(page)).toContainText('asked-2');
  await type(page, 'vim -u NONE /etc/services; echo closed-$((1+1))');
  await expect(screen(page)).toContainText('/etc/services');
  await type(page, ':q');
  await expect(screen(page)).toContainText('closed-2');
  await type(page, 'clear; echo still-$((1+1))-here');
  await expect(screen(page)).toContainText('still-2-here');
  const before = await screen(page).innerText();
  await page.reload();
  await expect(screen(page)).toContainText('still-2-here');
  await page.waitForTimeout(500);
  expect((await screen(page).innerText()).trimEnd()).toBe(before.trimEnd());
});

test('a second window shows the same terminal, and a query gets one answer', async ({ page, context }) => {
  await open(page, 'shared');
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.getByTestId('terminal')).toBeVisible();
  await page.bringToFront();
  await type(page, 'echo seen-by-$((1+1))');
  await expect(screen(page)).toContainText('seen-by-2');
  await expect(screen(other)).toContainText('seen-by-2');
  // Playwright gives both pages the focus. In a real browser only one window has it.
  await other.evaluate(() => Object.defineProperty(document, 'hasFocus', { value: () => false }));
  await type(page, `stty raw -echo; printf '\\033[6n'; sleep 0.7; dd bs=100 count=1 2>/dev/null | tr -d '\\033' | sed 's/^/answer:/'; stty sane; echo`);
  await expect(screen(page)).toContainText(/answer:\[\d+;\d+R/);
  await expect(screen(page)).not.toContainText(/R\s*\[\d+;\d+R/);
});

test('a long paste arrives whole', async ({ page }) => {
  await open(page, 'paste');
  await type(page, 'stty -echo; cat > /tmp/pasted; stty echo; md5sum /tmp/pasted; wc -c /tmp/pasted');
  await page.waitForTimeout(300);
  const text = Array.from({ length: 2500 }, (_, index) => `line ${index} with "quotes" and é 😀 text`).join('\n') + '\n';
  await page.getByTestId('terminal-input').evaluate((element, pasted) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', pasted);
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
  }, text);
  await page.keyboard.press('Control+D');
  await expect(screen(page)).toContainText(createHash('md5').update(text).digest('hex'), { timeout: 20_000 });
});

test('the terminal keeps Tab, copies with Ctrl+Shift+C, and Ctrl+Shift+Up leaves it', async ({ page }) => {
  await open(page, 'keys');
  await page.keyboard.type('echo co');
  await page.keyboard.press('Tab');
  await type(page, 'pied-text');
  await expect(screen(page)).toContainText('copied-text');
  const word = await screen(page).locator('div', { hasText: /^copied-text/ }).boundingBox();
  if (!word) throw new Error('the output is not on screen');
  await page.mouse.dblclick(word.x + 20, word.y + word.height / 2);
  await page.keyboard.press('Control+Shift+C');
  expect(await page.evaluate(() => window.harness.clipboard)).toEqual([expect.stringMatching(/^copied/)]);
  await page.keyboard.press('Control+Shift+ArrowUp');
  await expect(page.getByTestId('server-tabs-terminal')).toBeFocused();
});

test('Ctrl+F searches the scrollback, Enter moves between matches, and Escape returns to the shell', async ({ page }) => {
  await open(page, 'search');
  await type(page, `for i in $(seq 1 60); do echo "row $i needle-$((i%2))"; done; echo done-$((1+1))`);
  await expect(screen(page)).toContainText('done-2');
  await page.keyboard.press('Control+F');
  const input = page.getByTestId('terminal-search-input');
  await expect(input).toBeFocused();
  const count = page.getByTestId('terminal-search-count');
  await input.fill('needle-1');
  await expect(count).toHaveText('1 of 30');
  await input.press('Enter');
  await expect(count).toHaveText('2 of 30');
  await input.press('Shift+Enter');
  await expect(count).toHaveText('1 of 30');
  await input.fill('not-there');
  await expect(count).toHaveText('No matches');
  await input.fill('row 6 ');
  await expect(count).toHaveText('1 of 1');
  await input.press('Escape');
  await expect(page.getByTestId('terminal-search')).toBeHidden();
  await expect(page.getByTestId('terminal-input')).toBeFocused();
  await type(page, 'echo after-$((2+2))');
  await expect(screen(page)).toContainText('after-4');
});

test('the terminal toolbar zooms, saves scrollback and clears it', async ({ page }) => {
  const { home } = await setup(page);
  await open(page, 'toolbar');
  await type(page, `echo kept-$((1+1)); printf 'log line\\n'; echo tail-6`);
  await expect(screen(page)).toContainText('kept-2');
  const zoom = page.getByTestId('terminal-zoom');
  await expect(zoom).toHaveText('12px');
  const fontOf = () => screen(page).evaluate((element) => getComputedStyle(element).fontSize);
  const initialFont = await fontOf();
  await page.getByTestId('terminal-zoom-in-button').click();
  await expect(zoom).toHaveText('13px');
  await expect.poll(fontOf).not.toBe(initialFont);
  await page.getByTestId('terminal-zoom-out-button').click();
  await expect(zoom).toHaveText('12px');
  await expect.poll(fontOf).toBe(initialFont);
  await page.getByTestId('terminal-zoom-out-button').click();
  await expect(zoom).toHaveText('11px');
  await page.keyboard.press('Control+0');
  await expect(zoom).toHaveText('12px');
  await page.keyboard.press('Control+=');
  await expect(zoom).toHaveText('13px');
  await page.getByTestId('terminal-zoom-reset-button').click();
  await expect(zoom).toHaveText('12px');

  await page.getByTestId('terminal-save-button').click();
  await expect.poll(async () => (await toasts(page)).length).toBe(1);
  const message = (await toasts(page))[0] ?? '';
  expect(message).toMatch(/^Saved scrollback to ~\/.+\.log\.$/);
  const file = message.replace(/^Saved scrollback to /, '').replace(/\.$/, '').replace(/^~\//, `${home}/`);
  const content = readFileSync(file, 'utf8');
  expect(content).toContain('kept-2');
  expect(content).toContain('log line');
  expect(content).toContain('tail-6');

  await page.getByTestId('terminal-clear-button').click();
  await expect(screen(page)).not.toContainText('kept-2');
  await expect(screen(page)).not.toContainText('tail-6');
  await type(page, 'echo after-$((2+3))');
  await expect(screen(page)).toContainText('after-5');
});

test('mistakes show under their field, and without a folder only All projects can be chosen', async ({ page }) => {
  await page.goto('/');
  await press(page, 'servers-add-button');
  await expect(page.getByTestId('server-form-scope-project')).toBeDisabled();
  await page.getByTestId('server-form-port-input').fill('99999');
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('server-form-host-error')).toHaveText('Enter a host name or IP address.');
  await expect(page.getByTestId('server-form-port-error')).toHaveText('Enter a port from 1 to 65535.');
  await page.getByTestId('server-form-host-input').fill('example.com');
  await expect(page.getByTestId('server-form-host-error')).toBeHidden();
});

test('a server of this project is listed under it', async ({ page }) => {
  await page.goto(`/?dir=${encodeURIComponent(process.cwd())}`);
  await press(page, 'servers-add-button');
  await expect(page.getByTestId('server-form-scope-project')).toBeChecked();
  const { keyPath } = await setup(page);
  await fill(page, { host: '127.0.0.1', user: 'deploy', keyPath, name: 'mine' });
  await press(page, 'server-form-save-button');
  await expect(page.getByTestId('servers-project-group')).toContainText('mine');
  await expect(page.getByTestId('servers-all-group')).not.toContainText('mine');
});
