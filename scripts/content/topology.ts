import { parse } from 'yaml';

// wholePools names the worker pools with no node on another host.
export type Vm = { cluster: string; count: number; controlPlane: number; wholePools: string[] };
export type TopologyHost = {
  name: string;
  threads: number;
  memoryGiB: number;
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

function wholePoolsOn(host: string, cluster: ClusterDoc): string[] {
  return Object.entries(cluster.node_pools ?? {})
    .filter(([, pool]) => {
      const nodes = Object.values(pool.nodes ?? {});
      return pool.role === 'worker' && nodes.length > 0 && nodes.every((node) => node.host === host);
    })
    .map(([name]) => name);
}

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
      wholePools: wholePoolsOn(host, cluster),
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
    return {
      name: doc.name,
      threads: (doc.cpus?.exclusive ?? []).length + (doc.cpus?.shared ?? []).length,
      memoryGiB: Math.round((doc.hardware?.memory_mib ?? 0) / 1024),
      vms: vmsOn(doc.name, clusterDocs),
    };
  });
  return { clusters: order, hosts: summaries };
}
