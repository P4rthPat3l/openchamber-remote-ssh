import { defineConfig, devices } from '@playwright/test';

const port = 4189;

export default defineConfig({
  testDir: 'tests/ui',
  // All tests share one SSH server and one list of saved servers.
  workers: 1,
  timeout: 40_000,
  use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${port}`, viewport: { width: 392, height: 760 }, trace: 'retain-on-failure' },
  webServer: {
    command: 'bun tests/harness/server.ts',
    url: `http://127.0.0.1:${port}/`,
    timeout: 120_000,
    reuseExistingServer: false,
    // Killed outright, the harness could not stop the service and the container.
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
});
