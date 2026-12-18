import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { clusterIds, copyLogos, idOf, readStack } from './stack';

const fixture = join(import.meta.dir, '../../tests/fixtures/stack');
const kubernetes = join(fixture, 'examples/reference/kubernetes');

function copyFixture(): string {
  const dir = mkdtempSync(join(tmpdir(), 'stack-test-'));
  Bun.spawnSync(['cp', '-r', `${fixture}/.`, dir]);
  return dir;
}

function put(root: string, path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

test('an entry through autark8s/<kind>/ gives the folder after it', () => {
  expect(idOf('../../autark8s/controllers/cilium')).toBe('cilium');
  expect(idOf('../../autark8s/controllers/external-dns/provider/route53')).toBe('external-dns');
  expect(idOf('../../autark8s/controllers/alloy/signals/metrics')).toBe('alloy');
  expect(idOf('../../autark8s/configs/oidc-rbac')).toBe('oidc-rbac');
  expect(idOf('../../autark8s/apps/forgejo')).toBe('forgejo');
});

test('a local folder gives its first segment', () => {
  expect(idOf('zot')).toBe('zot');
  expect(idOf('./platform-monitoring')).toBe('platform-monitoring');
  expect(idOf('./zot')).toBe('zot');
  expect(idOf('gateway/routes')).toBe('gateway');
  expect(idOf('autark8s/controllers/cilium')).toBe('cilium');
  expect(idOf('./autark8s/controllers/cilium')).toBe('cilium');
  expect(idOf('my-autark8s/controllers/cilium')).toBe('my-autark8s');
});

test('an entry with no usable id is an error naming it', () => {
  for (const entry of ['..', '../zot', '.', '', 'https://example.com/x', 'a?ref=main']) {
    expect(() => idOf(entry)).toThrow(`cannot derive a component id from ${entry}`);
  }
});

test('a .yaml or .yml entry gives no id', () => {
  expect(idOf('topolvm/storage-classes.yaml')).toBe('');
  expect(idOf('alloy/alloy-ingest.sops.yaml')).toBe('');
  expect(idOf('x.yml')).toBe('');
});

test('a cluster reads resources, components and the Flux Kustomization components', () => {
  expect(clusterIds(join(kubernetes, 'observability'), 'observability')).toEqual([
    'alloy',
    'cilium',
    'envoy-gateway',
    'external-dns',
    'gateway',
    'gateway-api-crds',
    'image-automation',
    'lb-ipam',
    'lgtm',
    'platform-monitoring',
  ]);
  expect(clusterIds(join(kubernetes, 'ci'), 'ci')).toEqual([
    'actions-runner-controller',
    'arc-runners',
    'cilium',
    'image-automation',
    'topolvm',
  ]);
});

test("a generated folder counts its resources as the cluster's own components", () => {
  const root = copyFixture();
  try {
    const ci = join(root, 'examples/reference/kubernetes/ci');
    put(root, 'examples/reference/kubernetes/ci/configs/kustomization.yaml', 'resources:\n  - generated\n');
    put(
      root,
      'examples/reference/kubernetes/ci/configs/generated/kustomization.yaml',
      'resources:\n  - ../../../autark8s/configs/lb-ipam\n  - storage-classes.yaml\n',
    );
    expect(clusterIds(ci, 'ci')).toContain('lb-ipam');
    expect(clusterIds(ci, 'ci')).not.toContain('generated');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the stack has the per-cluster id sets, layers in catalogue order and the plumbing', () => {
  const stack = readStack(fixture);
  if (stack.absent) throw new Error('expected a stack');
  expect(stack.clusters['example-forgejo']).toEqual([
    'alloy',
    'cilium',
    'envoy-gateway',
    'forgejo',
    'gateway',
    'lb-ipam',
  ]);
  expect(stack.layers.map((l) => l.id)).toEqual(['apps', 'services', 'node', 'host']);
  expect(stack.layers[0].chips).toEqual([
    { label: 'LGTM stack', ids: ['lgtm'], logo: 'grafana/icon.svg' },
    { label: 'Forgejo', ids: ['forgejo'] },
    { label: 'CI runners', ids: ['arc-runners', 'actions-runner-controller'] },
  ]);
  expect(stack.layers[1].chips.map((c) => c.label)).toEqual([
    'Cilium',
    'Envoy Gateway',
    'external-dns',
    'TopoLVM',
    'Alloy',
  ]);
  expect(stack.layers[3].chips).toEqual([{ label: 'AlmaLinux', ids: [] }]);
  expect(stack.also.map((c) => c.label)).toEqual(['load-balancer IPs', 'image automation', 'platform monitoring']);
  expect(stack.slot).toEqual({ layer: 'apps', label: 'Your workloads' });
});

test('only the logos in use are kept, with their draw options', () => {
  const stack = readStack(fixture);
  if (stack.absent) throw new Error('expected a stack');
  expect(Object.keys(stack.logos)).toEqual([
    'cilium/icon-color.svg',
    'envoy/icon-color.svg',
    'flux/icon-color.svg',
    'grafana/icon.svg',
    'talos/logo.svg',
    'topolvm/logo.svg',
  ]);
  expect(stack.logos['topolvm/logo.svg']).toMatchObject({ backing: 'light', crop: { w: 104 } });
});

test('a deployed id with no catalogue entry fails and names the id and the cluster', () => {
  const root = copyFixture();
  try {
    put(root, 'examples/reference/kubernetes/ci/apps/kustomization.yaml', 'resources:\n  - mystery\n');
    expect(() => readStack(root)).toThrow('component mystery (cluster ci) has no entry');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a catalogue logo missing from design/assets fails', () => {
  const root = copyFixture();
  try {
    rmSync(join(root, 'design/assets/envoy/icon-color.svg'));
    expect(() => readStack(root)).toThrow('logo envoy/icon-color.svg is missing');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a tree without a catalogue has no stack', () => {
  const root = mkdtempSync(join(tmpdir(), 'stack-test-'));
  try {
    expect(readStack(root)).toEqual({ absent: true });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the slot comes from diagrams.yaml when it has one', () => {
  const root = copyFixture();
  try {
    put(root, 'scripts/diagrams/diagrams.yaml', 'layers:\n  slot: { layer: services, label: Your own apps }\n');
    const stack = readStack(root);
    expect(stack.absent ? null : stack.slot).toEqual({ layer: 'services', label: 'Your own apps' });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('copyLogos copies the used logos and clears the folder first', () => {
  const out = mkdtempSync(join(tmpdir(), 'stack-logos-'));
  try {
    put(out, 'stale.svg', 'x');
    copyLogos(fixture, readStack(fixture), out);
    expect(existsSync(join(out, 'stale.svg'))).toBe(false);
    expect(readFileSync(join(out, 'cilium/icon-color.svg'), 'utf8')).toContain('<svg');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('a bad spec.components entry fails naming the entry and the file', () => {
  for (const entry of ['flux-system/', 'flux-system/a?ref=1']) {
    const root = copyFixture();
    try {
      put(
        root,
        'examples/reference/kubernetes/ci/ci.autark8s.yaml',
        `kind: Kustomization\nspec:\n  components:\n    - ${entry}\n`,
      );
      expect(() => readStack(root)).toThrow(`ci.autark8s.yaml: cannot derive a component id from ${entry}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
});

test('a kustomization error names its file', () => {
  const root = copyFixture();
  try {
    put(root, 'examples/reference/kubernetes/ci/apps/kustomization.yaml', 'resources:\n  - ../x\n');
    expect(() => readStack(root)).toThrow('ci/apps/kustomization.yaml: cannot derive a component id from ../x');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a cluster directory whose Flux file is misnamed fails', () => {
  const root = copyFixture();
  try {
    Bun.spawnSync([
      'mv',
      join(root, 'examples/reference/kubernetes/ci/ci.autark8s.yaml'),
      join(root, 'examples/reference/kubernetes/ci/other.autark8s.yaml'),
    ]);
    expect(() => readStack(root)).toThrow('ci.autark8s.yaml');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a tree from a release that said name and apps_slot reads the same', () => {
  const root = copyFixture();
  try {
    put(
      root,
      'web-docs/components.yaml',
      readFileSync(join(root, 'web-docs/components.yaml'), 'utf8').replaceAll('tool: { label: ', 'tool: { name: '),
    );
    put(root, 'scripts/diagrams/diagrams.yaml', 'layers:\n  apps_slot: Your own apps\n  also_prefix: "Also:"\n');
    const stack = readStack(root);
    if (stack.absent) throw new Error('expected a stack');
    expect(stack.layers.map((l) => l.tool.label)).toEqual(['Flux', 'Flux', 'OpenTofu', 'Ansible']);
    expect(stack.slot).toEqual({ layer: 'apps', label: 'Your own apps' });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
