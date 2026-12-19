import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4329);
const systemChrome = '/usr/bin/google-chrome';

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    launchOptions: existsSync(systemChrome) ? { executablePath: systemChrome } : {},
  },
  webServer: {
    command: 'bun scripts/e2e-server.ts',
    url: `http://127.0.0.1:${port}/docs/v0.2/quickstart/`,
    env: { E2E_PORT: String(port) },
    timeout: 240_000,
    reuseExistingServer: false,
  },
});
