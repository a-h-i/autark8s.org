import type { TopologyHost } from './topology';

const list = (names: string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
const are = (names: string[]) => (names.length > 1 ? 'are' : 'is');
const sum = (hosts: TopologyHost[], cluster: string, field: 'count' | 'controlPlane') =>
  hosts.reduce((n, h) => n + (h.vms.find((vm) => vm.cluster === cluster)?.[field] ?? 0), 0);

export function clusterNote(cluster: string, clusters: string[]): string {
  const others = clusters.filter((c) => c !== cluster);
  const rest = others.length ? ` ${list(others)} keep${others.length > 1 ? '' : 's'} running.` : '';
  return `Losing ${cluster} takes only its own VMs down.${rest}`;
}

export function failureLine(host: TopologyHost, hosts: TopologyHost[], clusters: string[]): string {
  const total = (cluster: string) => sum(hosts, cluster, 'count');
  const down = host.vms.filter((vm) => vm.count === total(vm.cluster)).map((vm) => vm.cluster);
  const noControlPlane = host.vms
    .filter(
      (vm) =>
        vm.count < total(vm.cluster) &&
        vm.controlPlane > 0 &&
        vm.controlPlane === sum(hosts, vm.cluster, 'controlPlane'),
    )
    .map((vm) => vm.cluster);
  const partial = host.vms
    .filter((vm) => vm.count < total(vm.cluster) && !noControlPlane.includes(vm.cluster))
    .map((vm) => vm.cluster);
  const untouched = clusters.filter((c) => !host.vms.some((vm) => vm.cluster === c));
  return [
    down.length
      ? `${list(down)} go${down.length > 1 ? '' : 'es'} down with it: ${down.length > 1 ? 'they run' : 'it runs'} on ${host.name} alone.`
      : '',
    noControlPlane.length
      ? `${list(noControlPlane)} lose${noControlPlane.length > 1 ? '' : 's'} ${noControlPlane.length > 1 ? 'their control planes' : 'its control plane'}.`
      : '',
    partial.length ? `${list(partial)} lose${partial.length > 1 ? '' : 's'} VMs.` : '',
    untouched.length ? `${list(untouched)} ${are(untouched)} untouched.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export const pinningLine = (host: TopologyHost) =>
  host.exclusiveThreads
    ? `${host.exclusiveThreads} threads exclusive for pinned VMs, ${host.threads - host.exclusiveThreads} shared`
    : `${host.threads} threads, all shared`;
