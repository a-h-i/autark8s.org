import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFlows } from './flows';

const tempDir = () => mkdtempSync(join(tmpdir(), 'flows-test-'));

const sampleFlows = {
  version: 1,
  flows: [
    {
      id: 'add-an-app',
      label: 'Add an app',
      badge: '',
      summary: 'Deploy Zot on production.',
      cluster: 'production',
      steps: {
        command: {
          sentence: 'Run the command.',
          cmd: 'autark8s cluster component add production app:zot',
          stdout: 'created kubernetes/production/apps/zot/kustomization.yaml',
        },
        diff: {
          sentence: 'Review the diff.',
          files: [{ path: 'kubernetes/production/apps/kustomization.yaml', status: 'M' }],
          patch: '--- a/kustomization.yaml\n+++ b/kustomization.yaml\n+  - zot',
        },
        push: {
          sentence: 'Commit and push.',
          cmd: 'git add -A && git commit -m "Add Zot" && git push',
        },
        cluster: {
          sentence: 'Flux reconciles the resources.',
          components: [{ id: 'zot', label: 'Zot registry', layer: 'apps' }],
          resources: [{ kind: 'HelmRelease', name: 'zot', namespace: 'zot' }],
        },
      },
    },
  ],
};

test('returns absent when web-docs/flows.json does not exist', async () => {
  const dir = tempDir();
  expect(await readFlows(dir)).toEqual({ absent: true });
});

test('reads and Shiki-highlights valid web-docs/flows.json', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify(sampleFlows));

  const result = await readFlows(dir);
  expect(result.absent).toBe(false);
  if (result.absent) return;
  expect(result.flows).toHaveLength(1);
  expect(result.flows[0].id).toBe('add-an-app');
  expect(result.flows[0].steps.command.cmdHtml).toMatch(/--shiki-dark:#[0-9a-f]+/i);
  expect(result.flows[0].steps.diff.patchHtml).toMatch(/--shiki-light:#[0-9a-f]+/i);
  expect(result.flows[0].steps.push.cmdHtml).toContain('git');
});

test('throws on malformed web-docs/flows.json', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify({ version: 2, flows: [] }));

  await expect(readFlows(dir)).rejects.toThrow('version: 1');
});

test('throws when a flow is missing required fields', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify({ version: 1, flows: [{ id: 'bad' }] }));

  await expect(readFlows(dir)).rejects.toThrow('flows[0].label');
});
