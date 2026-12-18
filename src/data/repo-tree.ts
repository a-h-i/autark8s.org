export type Layer = 'declare' | 'host' | 'node' | 'platform' | 'apps';

export const layerLabel: Record<Layer, string> = {
  declare: 'you declare',
  host: 'Host',
  node: 'Node',
  platform: 'Platform',
  apps: 'Apps',
};

export type Derived = { path: string; note?: string; layer?: Layer; vswitch?: boolean };

export type Annotation = {
  path: string;
  note: string;
  layer?: Layer;
  perCluster?: Derived[];
  forHosts?: Derived;
};

// A perCluster path holds <cluster> and a forHosts path <host>; the build checks each against every cluster or host of the topology, relative to the project root.
export const annotations: Annotation[] = [
  { path: 'autark8s.yaml', note: "the project's settings", layer: 'declare' },
  { path: 'accounts/', note: 'provider credentials, SOPS-encrypted', layer: 'host' },
  {
    path: 'ansible/inventory/',
    note: 'host settings, encrypted',
    layer: 'host',
    forHosts: { path: 'host_vars/<host>.sops.yaml' },
  },
  { path: 'tofu/clusters/', note: "each cluster's VMs and DNS", layer: 'node', perCluster: [{ path: '<cluster>/' }] },
  {
    path: 'talos/',
    note: 'machine config patches per cluster',
    layer: 'node',
    perCluster: [{ path: '<cluster>/patches/' }],
  },
  {
    path: 'kubernetes/',
    note: 'what Flux applies per cluster',
    layer: 'platform',
    perCluster: [
      { path: '<cluster>/cluster-vars.yaml', note: 'rendered' },
      { path: '<cluster>/lb-pools.yaml', note: 'rendered', vswitch: true },
      { path: '<cluster>/controllers/generated/', note: 'rendered' },
      { path: '<cluster>/apps/', note: 'the apps it runs', layer: 'apps' },
    ],
  },
  { path: 'kubernetes/settings/', note: 'shared settings', layer: 'platform' },
  { path: 'mise.toml', note: 'tool pins' },
];

export const derivedPath = (dir: Annotation, derived: Derived, cluster?: string, host?: string): string =>
  `${dir.path}${derived.path.replace('<cluster>', cluster ?? '').replace('<host>', host ?? '')}`;

export function annotatedPaths(clusters: string[], hosts: string[]): string[] {
  const paths: string[] = ['topology/'];
  for (const dir of annotations) {
    paths.push(dir.path);
    for (const host of hosts) if (dir.forHosts) paths.push(derivedPath(dir, dir.forHosts, undefined, host));
    for (const cluster of clusters)
      for (const derived of dir.perCluster ?? []) paths.push(derivedPath(dir, derived, cluster));
  }
  return paths;
}
