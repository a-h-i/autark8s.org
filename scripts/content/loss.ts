import type { Topology, TopologyHost, Vm } from './topology';
import { few, list, say } from './words';

export type Count = { left: number; total: number };
export type Loss = {
  cluster: string;
  controlPlanes: Count;
  workers: Count;
  emptiedPools: string[];
  state: 'untouched' | 'api-works' | 'api-stops' | 'down';
};

const quorum = (voters: number) => Math.floor(voters / 2) + 1;

const sum = (hosts: TopologyHost[], cluster: string, nodesOf: (vm: Vm) => number) =>
  hosts
    .flatMap((host) => host.vms)
    .filter((vm) => vm.cluster === cluster)
    .reduce((total, vm) => total + nodesOf(vm), 0);

function stateOf(controlPlanes: Count, workers: Count): Loss['state'] {
  const left = controlPlanes.left + workers.left;
  if (left === controlPlanes.total + workers.total) return 'untouched';
  if (left === 0) return 'down';
  return controlPlanes.left >= quorum(controlPlanes.total) ? 'api-works' : 'api-stops';
}

// What each cluster has left once the named host is gone.
export function lossesWithout(lost: string, { clusters, hosts }: Topology): Loss[] {
  const others = hosts.filter((host) => host.name !== lost);
  return clusters.map((cluster) => {
    const count = (nodesOf: (vm: Vm) => number): Count => ({
      left: sum(others, cluster, nodesOf),
      total: sum(hosts, cluster, nodesOf),
    });
    const controlPlanes = count((vm) => vm.controlPlane);
    const workers = count((vm) => vm.count - vm.controlPlane);
    const lostVms = hosts.find((host) => host.name === lost)?.vms.find((vm) => vm.cluster === cluster);
    return {
      cluster,
      controlPlanes,
      workers,
      emptiedPools: lostVms?.wholePools ?? [],
      state: stateOf(controlPlanes, workers),
    };
  });
}

// The clusters whose API works on whichever single host is lost.
export function surviveAnyHost(topology: Topology): string[] {
  const stopped = topology.hosts
    .flatMap((host) => lossesWithout(host.name, topology))
    .filter((loss) => loss.state === 'api-stops' || loss.state === 'down')
    .map((loss) => loss.cluster);
  return topology.clusters.filter((cluster) => !stopped.includes(cluster));
}

function part({ left, total }: Count, what: string): string {
  if (left === 0) return total === 1 ? `no ${what}` : `none of its ${say(total)} ${what}s`;
  if (left < total) return `${say(left)} of ${say(total)} ${what}s`;
  return total === 1 ? `its ${what}` : `all ${say(total)} ${what}s`;
}

// One or more sentences on what the cluster has left.
export function lossLine({ state, controlPlanes, workers, emptiedPools }: Loss): string {
  if (state === 'untouched') return 'None of it ran on this host.';
  if (state === 'down') return 'All of it ran on this host.';
  if (state === 'api-works') {
    const parts = [part(controlPlanes, 'control plane')];
    if (workers.total > 0) parts.push(part(workers, 'worker'));
    const left = `It has ${parts.join(' and ')} left.`;
    if (emptiedPools.length === 0 || workers.left === 0) return left;
    return `${left} The ${list(emptiedPools)} ${emptiedPools.length === 1 ? 'pool has' : 'pools have'} none.`;
  }
  const why = controlPlanes.total === 1 ? 'Its only control plane was here.' : 'Too few control planes are left.';
  if (workers.left === 0) return `${why} Nothing can be changed or moved until a control plane is back.`;
  const where =
    workers.left === workers.total ? `its ${few(workers.left, 'worker')}` : `the ${few(workers.left, 'worker')} left`;
  return `${why} What runs on ${where} keeps running, but nothing can be changed or moved until a control plane is back.`;
}
