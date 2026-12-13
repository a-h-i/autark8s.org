import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { missingPaths, summariseTopology, trimYaml } from './topology';

const root = join(import.meta.dir, '../../tests/fixtures/topology');
const load = (dir: string) =>
  readdirSync(join(root, dir))
    .sort()
    .map((file) => ({ path: `topology/${dir}/${file}`, text: readFileSync(join(root, dir, file), 'utf8') }));
const hosts = load('hosts');
const clusters = load('clusters');
const vswitches = load('vswitches');

test('host-1 carries all of ci and one observability VM', async () => {
  const t = await summariseTopology(hosts, clusters, vswitches);
  expect(t.hosts.find((h) => h.name === 'host-1')!.vms).toEqual([
    { cluster: 'observability', count: 1, controlPlane: 0, vcpu: 4, memoryGiB: 24 },
    { cluster: 'ci', count: 3, controlPlane: 1, vcpu: 26, memoryGiB: 70 },
  ]);
});

test('hosts report threads, memory, exclusive threads and storage from the host file', async () => {
  const host = (await summariseTopology(hosts, clusters, vswitches)).hosts.find((h) => h.name === 'host-1')!;
  expect(host).toMatchObject({
    threads: 32,
    memoryGiB: 126,
    exclusiveThreads: 4,
    storage: 'two NVMe drives, LUKS, volume groups vms and data',
  });
});

test('a host with no VMs has an empty card', async () => {
  const extra = {
    path: 'topology/hosts/host-5.yaml',
    text: 'name: host-5\ncpus:\n  exclusive: []\n  shared: [0, 1]\nstorage:\n  volume_groups:\n    vms: { on: a, encrypted: true }\nhardware:\n  memory_mib: 2048\n  drives:\n    - { id: a, type: ssd }\n',
  };
  const t = await summariseTopology([...hosts, extra], clusters, vswitches);
  expect(t.hosts.find((h) => h.name === 'host-5')).toMatchObject({ threads: 2, memoryGiB: 2, vms: [] });
});

test('files list hosts, clusters by id, then vswitches, with the clusters each touches', async () => {
  const t = await summariseTopology(hosts, clusters, vswitches);
  expect(t.clusters).toEqual(['observability', 'ci', 'example-forgejo']);
  expect(t.files.map((f) => f.path)).toEqual([
    'topology/hosts/host-1.yaml',
    'topology/hosts/host-2.yaml',
    'topology/hosts/host-3.yaml',
    'topology/hosts/host-4.yaml',
    'topology/clusters/observability.yaml',
    'topology/clusters/ci.yaml',
    'topology/clusters/example-forgejo.yaml',
    'topology/vswitches/ingress.yaml',
  ]);
  const byName = (name: string) => t.files.find((f) => f.name === name)!;
  expect(byName('host-1').clusters).toEqual(['observability', 'ci']);
  expect(byName('ci').clusters).toEqual(['ci']);
  expect(byName('ingress').clusters).toEqual(['observability', 'example-forgejo']);
  expect(byName('ci').yaml.startsWith('name: ci')).toBe(true);
});

test('trimYaml drops the comment header', () => {
  expect(trimYaml('# yaml-language-server: x\n# note\nname: ci\nid: 2\n', 24)).toBe('name: ci\nid: 2');
});

test('trimYaml cuts at the line limit and marks the cut', () => {
  expect(trimYaml('a: 1\nb: 2\nc: 3\n', 2)).toBe('a: 1\nb: 2\n…');
});

test('missing annotated paths are reported', () => {
  expect(missingPaths(['ansible/', 'gone/'], (p) => p === 'ansible/')).toEqual(['gone/']);
});

test('a highlighted file carries both themes colours and keeps its text', async () => {
  const t = await summariseTopology(hosts, clusters, vswitches);
  const file = t.files.find((f) => f.path === 'topology/hosts/host-1.yaml')!;
  expect(file.html).toMatch(/--shiki-dark:#[0-9a-f]+/i);
  expect(file.html).toMatch(/--shiki-light:#[0-9a-f]+/i);
  const text = file.html.replace(/<[^>]+>/g, '').replaceAll('&#x20;', ' ');
  expect(text).toContain('name: host-1');
  expect(file.yaml).toStartWith('name: host-1');
});
