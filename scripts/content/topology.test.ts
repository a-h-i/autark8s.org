import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { summariseTopology } from './topology';

const root = join(import.meta.dir, '../../tests/fixtures/topology');
const load = (dir: string) =>
  readdirSync(join(root, dir))
    .sort()
    .map((file) => ({ path: `topology/${dir}/${file}`, text: readFileSync(join(root, dir, file), 'utf8') }));
const hosts = load('hosts');
const clusters = load('clusters');

test('host-1 carries all of ci and one observability VM', () => {
  const t = summariseTopology(hosts, clusters);
  expect(t.hosts.find((h) => h.name === 'host-1')!.vms).toEqual([
    { cluster: 'observability', count: 1, controlPlane: 0, vcpu: 4, memoryGiB: 24 },
    { cluster: 'ci', count: 3, controlPlane: 1, vcpu: 26, memoryGiB: 70 },
  ]);
});

test('hosts report threads, memory, exclusive threads and storage from the host file', () => {
  const host = summariseTopology(hosts, clusters).hosts.find((h) => h.name === 'host-1')!;
  expect(host).toMatchObject({
    threads: 32,
    memoryGiB: 126,
    exclusiveThreads: 4,
    storage: 'two NVMe drives, LUKS, volume groups vms and data',
  });
});

test('a host with no VMs has an empty card', () => {
  const extra = {
    path: 'topology/hosts/host-5.yaml',
    text: 'name: host-5\ncpus:\n  exclusive: []\n  shared: [0, 1]\nstorage:\n  volume_groups:\n    vms: { on: a, encrypted: true }\nhardware:\n  memory_mib: 2048\n  drives:\n    - { id: a, type: ssd }\n',
  };
  const t = summariseTopology([...hosts, extra], clusters);
  expect(t.hosts.find((h) => h.name === 'host-5')).toMatchObject({ threads: 2, memoryGiB: 2, vms: [] });
});

test('clusters are ordered by id', () => {
  const t = summariseTopology(hosts, clusters);
  expect(t.clusters).toEqual(['observability', 'ci', 'example-forgejo']);
});
