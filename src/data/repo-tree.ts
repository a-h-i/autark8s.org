export type Layer = 'declare' | 'host' | 'node' | 'platform' | 'apps';

export const layerLabel: Record<Layer, string> = {
  declare: 'you declare',
  host: 'Host',
  node: 'Node',
  platform: 'Platform',
  apps: 'Apps',
};

export type Derived = { path: string; note?: string };

export type Annotation = {
  path: string;
  note: string;
  layer: Layer;
  perCluster?: Derived[];
  forHosts?: Derived;
};

// A perCluster path holds <cluster>; the build checks each one against every cluster of the topology, relative to the project root.
export const annotations: Annotation[] = [
  { path: 'autark8s.yaml', note: "the project's settings", layer: 'declare' },
  { path: 'accounts/', note: 'provider credentials, SOPS-encrypted', layer: 'host' },
  { path: 'ansible/inventory/', note: "each host's own settings, encrypted", layer: 'host', forHosts: { path: 'host_vars/', note: 'one file per host' } },
  { path: 'tofu/clusters/', note: "each cluster's VMs and DNS", layer: 'node', perCluster: [{ path: '<cluster>/' }] },
  { path: 'talos/', note: 'machine config patches per cluster', layer: 'node', perCluster: [{ path: '<cluster>/patches/' }] },
  {
    path: 'kubernetes/',
    note: 'what Flux applies per cluster',
    layer: 'platform',
    perCluster: [{ path: '<cluster>/cluster-vars.yaml', note: 'rendered' }, { path: '<cluster>/apps/', note: 'the apps it runs' }],
  },
  { path: 'kubernetes/settings/', note: 'settings every cluster shares', layer: 'platform' },
  { path: 'mise.toml', note: 'the tool pins and the autark8s tools', layer: 'declare' },
];

export const derivedPath = (dir: Annotation, derived: Derived, cluster?: string): string =>
  `${dir.path}${derived.path.replace('<cluster>', cluster ?? '')}`;

export function annotatedPaths(clusters: string[]): string[] {
  const paths: string[] = ['topology/'];
  for (const dir of annotations) {
    paths.push(dir.path);
    if (dir.forHosts) paths.push(derivedPath(dir, dir.forHosts));
    for (const cluster of clusters) for (const derived of dir.perCluster ?? []) paths.push(derivedPath(dir, derived, cluster));
  }
  return paths;
}
