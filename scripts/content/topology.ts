import { parse } from 'yaml';

export type Vm = { cluster: string; count: number; controlPlane: number };
export type TopologyHost = {
  name: string;
  threads: number;
  memoryGiB: number;
  exclusiveThreads: number;
  vms: Vm[];
};
export type Topology = { clusters: string[]; hosts: TopologyHost[] };

type Node = { host: string };
type ClusterDoc = {
  name: string;
  id: number;
  node_pools?: Record<string, { role?: string; nodes?: Record<string, Node> }>;
};
type HostDoc = {
  name: string;
  cpus?: { exclusive?: number[]; shared?: number[] };
  hardware?: { memory_mib?: number };
};

function vmsOn(host: string, clusters: ClusterDoc[]): Vm[] {
  const vms: Vm[] = [];
  for (const cluster of clusters) {
    const placed = Object.values(cluster.node_pools ?? {}).flatMap((pool) =>
      Object.values(pool.nodes ?? {})
        .filter((node) => node.host === host)
        .map(() => pool.role),
    );
    if (!placed.length) continue;
    const controlPlane = placed.filter((role) => role === 'controlplane').length;
    vms.push({
      cluster: cluster.name,
      count: placed.length,
      controlPlane,
    });
  }
  return vms;
}

const parseAll = <T>(files: string[]) => files.map((file) => parse(file) as T);

export function summariseTopology(hostFiles: string[], clusterFiles: string[]): Topology {
  const clusterDocs = parseAll<ClusterDoc>(clusterFiles).sort((a, b) => a.id - b.id);
  const order = clusterDocs.map((c) => c.name);

  const hosts = parseAll<HostDoc>(hostFiles);
  const summaries: TopologyHost[] = hosts.map((doc) => {
    const exclusive = doc.cpus?.exclusive ?? [];
    return {
      name: doc.name,
      threads: exclusive.length + (doc.cpus?.shared ?? []).length,
      memoryGiB: Math.round((doc.hardware?.memory_mib ?? 0) / 1024),
      exclusiveThreads: exclusive.length,
      vms: vmsOn(doc.name, clusterDocs),
    };
  });
  return { clusters: order, hosts: summaries };
}
