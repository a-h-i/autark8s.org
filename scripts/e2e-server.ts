import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeRepo } from '../tests/fixtures/make-repo';

const port = process.env.E2E_PORT ?? '4329';
const repo = join(mkdtempSync(join(tmpdir(), 'autark8s-e2e-')), 'repo');
makeRepo(repo);

for (const command of [['bun', 'run', 'content'], ['bun', 'run', 'build']]) {
  const result = Bun.spawnSync(command, { env: { ...process.env, AUTARK8S_REPO: repo }, stdout: 'inherit', stderr: 'inherit' });
  if (result.exitCode !== 0) process.exit(result.exitCode);
}

const preview = Bun.spawn(['node_modules/.bin/astro', 'preview', '--ignore-lock', '--port', port, '--host', '127.0.0.1'], { stdout: 'inherit', stderr: 'inherit' });
process.on('SIGTERM', () => preview.kill());
process.on('SIGINT', () => preview.kill());
process.exit(await preview.exited);
