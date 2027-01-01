import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { makeRepo } from '../tests/fixtures/make-repo';
import { releasesFixture } from '../tests/fixtures/releases';
import { visionStateFixture } from '../tests/fixtures/vision-state';

const port = process.env.E2E_PORT ?? '4329';
const repo = join(mkdtempSync(join(tmpdir(), 'autark8s-e2e-')), 'repo');
makeRepo(repo);
const visionState = join(dirname(repo), 'vision-state.json');
writeFileSync(visionState, JSON.stringify(visionStateFixture()));
const releases = join(dirname(repo), 'releases.json');
writeFileSync(releases, JSON.stringify(releasesFixture()));

for (const command of [
  ['bun', 'run', 'content'],
  ['bun', 'run', 'build'],
]) {
  const result = Bun.spawnSync(command, {
    env: {
      ...process.env,
      AUTARK8S_REPO: repo,
      AUTARK8S_VISION_STATE: visionState,
      AUTARK8S_RELEASES: releases,
      AUTARK8S_RECORDING: 'tests/fixtures/recording',
    },
    stdout: 'inherit',
    stderr: 'inherit',
  });
  if (result.exitCode !== 0) process.exit(result.exitCode);
}

const preview = Bun.spawn(
  ['node_modules/.bin/astro', 'preview', '--ignore-lock', '--port', port, '--host', '127.0.0.1'],
  { stdout: 'inherit', stderr: 'inherit' },
);
process.on('SIGTERM', () => preview.kill());
process.on('SIGINT', () => preview.kill());
process.exit(await preview.exited);
