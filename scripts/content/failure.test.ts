import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { clusterNote, failureLine, pinningLine } from './failure';
import { summariseTopology } from './topology';

const root = join(import.meta.dir, '../../tests/fixtures/topology');
const load = (dir: string) =>
  readdirSync(join(root, dir))
    .sort()
    .map((file) => ({ path: `topology/${dir}/${file}`, text: readFileSync(join(root, dir, file), 'utf8') }));
const t = await summariseTopology(load('hosts'), load('clusters'), load('vswitches'));
const line = (name: string) =>
  failureLine(
    t.hosts.find((h) => h.name === name)!,
    t.hosts,
    t.clusters,
  );

test('a cluster whose every VM is on the host goes down with it', () => {
  expect(line('host-1')).toBe(
    'ci goes down with it: it runs on host-1 alone. observability loses VMs. example-forgejo is untouched.',
  );
});

test('a cluster that loses all its control-plane nodes loses its control plane', () => {
  expect(line('host-2')).toBe('observability loses its control plane. example-forgejo loses VMs. ci is untouched.');
  expect(line('host-3')).toBe('example-forgejo loses its control plane. observability and ci are untouched.');
});

test('the cluster note names the clusters that keep running', () => {
  expect(clusterNote('ci', t.clusters)).toBe(
    'Losing ci takes only its own VMs down. observability and example-forgejo keep running.',
  );
});

test('the pinning line splits exclusive and shared threads', () => {
  expect(pinningLine(t.hosts.find((h) => h.name === 'host-1')!)).toBe('4 threads exclusive for pinned VMs, 28 shared');
});
