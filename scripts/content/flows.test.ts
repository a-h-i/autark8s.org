import { expect, test } from 'bun:test';
import { afterEach } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFlows } from './flows';

const tempDirs: string[] = [];
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), 'flows-test-'));
  tempDirs.push(dir);
  return dir;
};
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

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

test('throws when web-docs/flows.json does not exist', async () => {
  const dir = tempDir();
  await expect(readFlows(dir)).rejects.toThrow('web-docs/flows.json: missing');
});

test('throws when web-docs/flows.json has no flows', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify({ version: 1, flows: [] }));

  await expect(readFlows(dir)).rejects.toThrow('at least one flow');
});

test('reads and Shiki-highlights valid web-docs/flows.json', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify(sampleFlows));

  const flows = await readFlows(dir);
  expect(flows).toHaveLength(1);
  expect(flows[0].id).toBe('add-an-app');
  expect(flows[0].steps.command.cmdHtml).toMatch(/--shiki-dark:#[0-9a-f]+/i);
  expect(flows[0].steps.diff.patchHtml).toMatch(/--shiki-light:#[0-9a-f]+/i);
  expect(flows[0].steps.push.cmdHtml).toContain('git');
  expect(flows[0].steps.command).not.toHaveProperty('cmd');
  expect(flows[0].steps.command).not.toHaveProperty('stdout');
  expect(flows[0].steps.diff).not.toHaveProperty('patch');
});

test('throws on malformed web-docs/flows.json', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify({ version: 2, flows: [] }));

  await expect(readFlows(dir)).rejects.toThrow('version: 1');
});

test('throws on invalid JSON', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), '{');

  await expect(readFlows(dir)).rejects.toThrow('invalid JSON');
});

test('throws when a flow is missing required fields', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify({ version: 1, flows: [{ id: 'bad' }] }));

  await expect(readFlows(dir)).rejects.toThrow('flows[0].label');
});

test('preserves empty stdout without highlighting it', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  const flows = structuredClone(sampleFlows);
  flows.flows[0].steps.command.stdout = '';
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify(flows));

  const result = await readFlows(dir);
  expect(result[0].steps.command.stdoutHtml).toBe('');
});

test.each([
  ['badge', (flow: Record<string, unknown>) => (flow.badge = null), 'flows[0].badge'],
  [
    'stdout',
    (flow: Record<string, unknown>) =>
      (((flow.steps as Record<string, unknown>).command as Record<string, unknown>).stdout = 42),
    'flows[0].steps.command.stdout',
  ],
  [
    'namespace',
    (flow: Record<string, unknown>) =>
      ((
        (
          ((flow.steps as Record<string, unknown>).cluster as Record<string, unknown>).resources as unknown[]
        )[0] as Record<string, unknown>
      ).namespace = false),
    'flows[0].steps.cluster.resources[0].namespace',
  ],
])('throws when optional %s is not a string', async (_field, mutate, path) => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  const flows = structuredClone(sampleFlows);
  mutate(flows.flows[0]);
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify(flows));

  await expect(readFlows(dir)).rejects.toThrow(path);
});

test.each(['duplicate', 'lose-a-host'])('rejects %s flow IDs', async (kind) => {
  const dir = tempDir();
  mkdirSync(join(dir, 'web-docs'), { recursive: true });
  const flows = structuredClone(sampleFlows);
  flows.flows.push({ ...flows.flows[0], id: kind === 'duplicate' ? 'add-an-app' : 'lose-a-host' });
  writeFileSync(join(dir, 'web-docs/flows.json'), JSON.stringify(flows));

  await expect(readFlows(dir)).rejects.toThrow('duplicate or reserved flow id');
});
