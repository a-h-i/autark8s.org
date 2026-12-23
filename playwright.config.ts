import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const rawPort = process.env.E2E_PORT?.trim() || '4329';
const port = Number(rawPort);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`E2E_PORT must be an integer between 1 and 65535, got "${rawPort}"`);
}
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
