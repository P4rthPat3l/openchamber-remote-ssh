import { defineConfig, devices } from '@playwright/test';

const port = 4189;

export default defineConfig({
  testDir: 'tests/ui',
  // All tests share one SSH server and one list of saved servers.
  workers: 1,
  timeout: 40_000,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'panel', testIgnore: /phone\.spec\.ts$/, use: { ...devices['Desktop Chrome'], viewport: { width: 392, height: 760 } } },
    // A small touch phone, in Chromium: coarse pointer, no hover, 16 px input text and the real viewport meta.
    { name: 'phone', testMatch: /phone\.spec\.ts$/, use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } },
  ],
  webServer: {
    command: 'bun tests/harness/server.ts',
    url: `http://127.0.0.1:${port}/`,
    timeout: 120_000,
    reuseExistingServer: false,
    // Killed outright, the harness could not stop the service and the container.
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
});
