import { expect, open, press, screen, setup, tab, test } from './fixtures.ts';

test('overview shows live server details, refreshes, and leaves the terminal working', async ({ page }) => {
  const { port } = await setup(page);
  await open(page, 'overview');
  await tab(page, 'overview').click();
  await expect(page.getByTestId('overview')).toBeVisible();
  await expect(page.getByTestId('overview-os')).toContainText('Linux');
  await expect(page.getByTestId('overview-uptime')).not.toContainText('Not reported');
  const load = page.getByTestId('overview-load');
  await expect(load).toContainText('1 min');
  await expect(load).toContainText('5 min');
  await expect(load).toContainText('15 min');
  await expect(load.getByText(/^\d+\.\d\d$/)).toHaveCount(3);
  await expect(load).toContainText(/CPU cores?/);
  await expect(load).toContainText('not a percentage');
  const memory = page.getByTestId('overview-memory');
  await expect(memory).toContainText('RAM');
  await expect(memory).toContainText('% used');
  await expect(memory).toContainText(' of ');
  await expect(memory).toContainText('available for programs');
  await expect(page.getByTestId('overview-ports')).toContainText(String(port));
  await expect(page.getByTestId('overview-ports')).toContainText('open');
  const disks = page.getByTestId('overview-disks');
  await expect(disks).toContainText('/');
  await expect(disks).toContainText('total');
  await expect(disks).toContainText('Mounted filesystems');
  await expect(disks).toContainText('% used');
  await expect(disks).toContainText(' of ');
  await expect(disks).toContainText('Unmounted disks and swap are not included');
  await expect(page.getByTestId('overview-users')).toBeVisible();

  const refreshed = page.waitForRequest('**/service/overview');
  await page.getByTestId('overview-refresh-button').click();
  await refreshed;

  await tab(page, 'terminal').click();
  await page.keyboard.type('echo over-$((40+2))');
  await page.keyboard.press('Enter');
  await expect(screen(page)).toContainText('over-42');

  await page.keyboard.type('exit');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('server-ended')).toContainText('Session ended');
  await tab(page, 'overview').click();
  await expect(page.getByTestId('overview-not-connected')).toContainText('Not connected');
});

test('overview shows Not reported for fields the server could not provide', async ({ page }) => {
  await open(page, 'overview-empty');
  await page.route('**/service/overview', async (route) => {
    await route.fulfill({
      json: {
        status: 200,
        body: JSON.stringify({
          os: null,
          uptimeSeconds: null,
          loadAverage: null,
          cpuCount: null,
          memory: null,
          disks: [],
          listeningPorts: null,
          users: null,
          collectedAt: 1,
        }),
      },
    });
  });
  await tab(page, 'overview').click();
  await expect(page.getByTestId('overview')).toBeVisible();
  await expect(page.getByTestId('overview-uptime')).toContainText('Not reported');
  await expect(page.getByTestId('overview-load')).toContainText('Not reported');
  await expect(page.getByTestId('overview-memory')).toContainText('Not reported');
  await expect(page.getByTestId('overview-disks')).toContainText('Not reported');
  await expect(page.getByTestId('overview-ports')).toContainText('Not reported');
  await expect(page.getByTestId('overview-users')).toContainText('Not reported');
  await expect(page.getByTestId('overview-ports')).not.toContainText('None reported');
  await expect(page.getByTestId('overview-users')).not.toContainText('No one is logged in');
});

test('overview shows an error with a retry when the request fails', async ({ page }) => {
  await open(page, 'overview-error');
  let isFirst = true;
  await page.route('**/service/overview', async (route) => {
    if (isFirst) {
      isFirst = false;
      await route.fulfill({ json: { status: 500, body: JSON.stringify({ error: { code: 'FAILED', message: 'No overview from this server.' } }) } });
    } else await route.continue();
  });
  await tab(page, 'overview').click();
  await expect(page.getByTestId('overview-error')).toContainText('No overview from this server.');
  await press(page, 'overview-retry-button');
  await expect(page.getByTestId('overview')).toBeVisible();
});
