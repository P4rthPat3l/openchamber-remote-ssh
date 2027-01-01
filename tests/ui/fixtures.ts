import { expect, test as base, type Page } from '@playwright/test';

export { expect };

type Setup = { port: number; keyPath: string; lockedKeyPath: string; home: string };
export const setup = async (page: Page): Promise<Setup> => (await page.request.get('/sshd')).json();

// Every test starts without servers, and fails on an uncaught exception.
export const test = base.extend<{ cleanup: void }>({
  cleanup: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      for (let pass = 0; pass < 3; pass++) {
        const { body } = await (await page.request.post('/service/state', { data: { directory: process.cwd() } })).json();
        const servers = JSON.parse(body).servers as { id: string }[];
        if (servers.length === 0) break;
        for (const { id } of servers) await page.request.post('/service/server/remove', { data: { id } });
      }
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export const press = (page: Page, testId: string) => page.getByTestId(testId).getByRole('button').click();
export const toasts = (page: Page) => page.evaluate(() => window.harness.toasts);
export const screen = (page: Page) => page.getByTestId('terminal').locator('.xterm-rows');

export async function fill(page: Page, fields: Record<string, string>) {
  for (const [field, value] of Object.entries(fields)) await page.getByTestId(`server-form-${field}-input`).fill(value);
}

export async function trust(page: Page) {
  await expect(page.getByTestId('server-trust')).toContainText('SHA256:');
  await press(page, 'server-trust-confirm-button');
  await expect(page.getByTestId('server-status')).toHaveText('Connected');
  await expect(screen(page)).toContainText('$');
}

/** Adds a server that signs in with a key, and opens its terminal. */
export async function open(page: Page, name: string) {
  const { port, keyPath } = await setup(page);
  await page.goto('/');
  await press(page, 'servers-add-button');
  await fill(page, { host: '127.0.0.1', port: String(port), user: 'deploy', keyPath, name });
  await press(page, 'server-form-save-connect-button');
  await trust(page);
}

export async function pickFromMenu(page: Page, item: 'edit' | 'copy' | 'disconnect' | 'remove') {
  await page.getByTestId('server-menu-button').click();
  await page.getByTestId(`server-menu-${item}-button`).click();
}

export const tab = (page: Page, name: 'terminal' | 'files' | 'overview') => page.getByTestId(`server-tabs-${name}`);
export const path = (page: Page) => page.getByTestId('files-path-input');
export const row = (page: Page, name: string) => page.locator('.file-row').filter({ has: page.getByText(name, { exact: true }) });
export async function show(page: Page, folder: string) {
  await path(page).fill(folder);
  await path(page).press('Enter');
  await expect(path(page)).toHaveValue(folder);
}

/** Shows the Files tab for the first time, and waits for the home folder before anything is typed. */
export async function firstFiles(page: Page) {
  await tab(page, 'files').click();
  await expect(path(page)).toHaveValue('/home/deploy');
}
