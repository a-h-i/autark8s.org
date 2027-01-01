import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { summariseTopology } from './topology';

const root = join(import.meta.dir, '../../tests/fixtures/topology');
const load = (dir: string) =>
  readdirSync(join(root, dir))
    .sort()
    .map((file) => readFileSync(join(root, dir, file), 'utf8'));
const hosts = load('hosts');
const clusters = load('clusters');

test('host-1 carries all of ci and one observability VM', () => {
  const t = summariseTopology(hosts, clusters);
  expect(t.hosts.find((h) => h.name === 'host-1')!.vms).toEqual([
    { cluster: 'observability', count: 1, controlPlane: 0, wholePools: [] },
    { cluster: 'ci', count: 3, controlPlane: 1, wholePools: ['services', 'runners'] },
  ]);
});

test('hosts report threads and memory from the host file', () => {
  const host = summariseTopology(hosts, clusters).hosts.find((h) => h.name === 'host-1')!;
  expect(host).toMatchObject({
    threads: 32,
    memoryGiB: 126,
  });
});

test('a host with no VMs has an empty card', () => {
  const extra = 'name: host-5\ncpus: { shared: [0, 1] }\nhardware: { memory_mib: 2048 }';
  const t = summariseTopology([...hosts, extra], clusters);
  expect(t.hosts.find((h) => h.name === 'host-5')).toMatchObject({ threads: 2, memoryGiB: 2, vms: [] });
});

test('clusters are ordered by id', () => {
  const t = summariseTopology(hosts, clusters);
  expect(t.clusters).toEqual(['observability', 'ci', 'example-forgejo']);
});
