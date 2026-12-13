import { codeToHtml } from 'shiki';
import { parse } from 'yaml';

export type TopologyFile = { path: string; text: string };
export type Vm = { cluster: string; count: number; controlPlane: number; vcpu: number; memoryGiB: number };
export type TopologyHost = {
  name: string;
  threads: number;
  memoryGiB: number;
  exclusiveThreads: number;
  storage: string;
  vms: Vm[];
};
export type DeclaredFile = {
  path: string;
  kind: 'host' | 'cluster' | 'vswitch';
  name: string;
  clusters: string[];
  yaml: string;
  html: string;
};
export type Topology = { clusters: string[]; hosts: TopologyHost[]; files: DeclaredFile[] };

type Node = { host: string; vcpu: number; memory_mib: number };
type ClusterDoc = {
  name: string;
  id: number;
  node_pools?: Record<string, { role?: string; nodes?: Record<string, Node> }>;
};
type HostDoc = {
  name: string;
  cpus?: { exclusive?: number[]; shared?: number[] };
  storage?: { volume_groups?: Record<string, { encrypted?: boolean }>; system?: { encrypted?: boolean } };
  hardware?: { memory_mib?: number; drives?: { type?: string }[] };
};
type VswitchDoc = { name: string; clusters?: Record<string, unknown> };

const DRIVE_LABEL: Record<string, string> = { nvme: 'NVMe', ssd: 'SATA SSD', hdd: 'HDD' };
const NUMBER_WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

export function trimYaml(text: string, maxLines = 24): string {
  const lines = text.replace(/\s+$/, '').split('\n');
  while (lines.length && lines[0].startsWith('#')) lines.shift();
  return lines.length > maxLines ? `${lines.slice(0, maxLines).join('\n')}\n…` : lines.join('\n');
}

export function missingPaths(annotated: string[], exists: (path: string) => boolean): string[] {
  return annotated.filter((path) => !exists(path));
}

function storageLine(host: HostDoc): string {
  const counts = new Map<string, number>();
  for (const drive of host.hardware?.drives ?? []) {
    const label = DRIVE_LABEL[drive.type ?? ''] ?? drive.type ?? 'disk';
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const drives = [...counts]
    .map(([label, n]) => `${NUMBER_WORD[n] ?? n} ${label} drive${n > 1 ? 's' : ''}`)
    .join(' and ');
  const groups = Object.entries(host.storage?.volume_groups ?? {});
  const encrypted = host.storage?.system?.encrypted || groups.some(([, g]) => g.encrypted);
  const names = groups.map(([name]) => name);
  const vgs = names.length ? `volume group${names.length > 1 ? 's' : ''} ${names.join(' and ')}` : '';
  return [drives, encrypted ? 'LUKS' : '', vgs].filter(Boolean).join(', ');
}

function vmsOn(host: string, clusters: ClusterDoc[]): Vm[] {
  const vms: Vm[] = [];
  for (const cluster of clusters) {
    const placed = Object.values(cluster.node_pools ?? {}).flatMap((pool) =>
      Object.values(pool.nodes ?? {})
        .filter((node) => node.host === host)
        .map((node) => ({ node, role: pool.role })),
    );
    if (!placed.length) continue;
    const nodes = placed.map((p) => p.node);
    const mib = nodes.reduce((sum, node) => sum + node.memory_mib, 0);
    const controlPlane = placed.filter((p) => p.role === 'controlplane').length;
    vms.push({
      cluster: cluster.name,
      count: nodes.length,
      controlPlane,
      vcpu: nodes.reduce((sum, node) => sum + node.vcpu, 0),
      memoryGiB: Math.round(mib / 1024),
    });
  }
  return vms;
}

const parseAll = <T>(files: TopologyFile[]) => files.map((file) => ({ file, doc: parse(file.text) as T }));

export const highlightYaml = (text: string) =>
  codeToHtml(text, { lang: 'yaml', themes: { dark: 'github-dark', light: 'github-light' }, defaultColor: false });

export async function summariseTopology(
  hostFiles: TopologyFile[],
  clusterFiles: TopologyFile[],
  vswitchFiles: TopologyFile[],
): Promise<Topology> {
  const clusters = parseAll<ClusterDoc>(clusterFiles).sort((a, b) => a.doc.id - b.doc.id);
  const clusterDocs = clusters.map((c) => c.doc);
  const order = clusterDocs.map((c) => c.name);
  const byOrder = (names: string[]) => order.filter((name) => names.includes(name));

  const hosts = parseAll<HostDoc>(hostFiles);
  const summaries: TopologyHost[] = hosts.map(({ doc }) => {
    const exclusive = doc.cpus?.exclusive ?? [];
    return {
      name: doc.name,
      threads: exclusive.length + (doc.cpus?.shared ?? []).length,
      memoryGiB: Math.round((doc.hardware?.memory_mib ?? 0) / 1024),
      exclusiveThreads: exclusive.length,
      storage: storageLine(doc),
      vms: vmsOn(doc.name, clusterDocs),
    };
  });
  const clustersOn = (host: string) => summaries.find((h) => h.name === host)!.vms.map((vm) => vm.cluster);

  const files: Omit<DeclaredFile, 'html'>[] = [
    ...hosts.map(({ file, doc }) => ({
      path: file.path,
      kind: 'host' as const,
      name: doc.name,
      clusters: clustersOn(doc.name),
      yaml: trimYaml(file.text),
    })),
    ...clusters.map(({ file, doc }) => ({
      path: file.path,
      kind: 'cluster' as const,
      name: doc.name,
      clusters: [doc.name],
      yaml: trimYaml(file.text),
    })),
    ...parseAll<VswitchDoc>(vswitchFiles).map(({ file, doc }) => ({
      path: file.path,
      kind: 'vswitch' as const,
      name: doc.name,
      clusters: byOrder(Object.keys(doc.clusters ?? {})),
      yaml: trimYaml(file.text),
    })),
  ];
  return {
    clusters: order,
    hosts: summaries,
    files: await Promise.all(files.map(async (file) => ({ ...file, html: await highlightYaml(file.yaml) }))),
  };
}
