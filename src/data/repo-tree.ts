export type Layer = 'declare' | 'host' | 'node' | 'platform' | 'apps' | 'rules';

export const layerLabel: Record<Layer, string> = {
  declare: 'you declare',
  host: 'Host',
  node: 'Node',
  platform: 'Platform',
  apps: 'Apps',
  rules: 'Rules',
};

export type Derived = { path: string; note?: string };

export type Annotation = {
  path: string;
  note: string;
  layer: Layer;
  perCluster?: Derived;
  forHosts?: Derived;
};

// A perCluster path holds <cluster>; the build checks each one against every cluster of the topology.
export const annotations: Annotation[] = [
  { path: 'ansible/', note: 'hosts: OS, LUKS, libvirt, nftables', layer: 'host', forHosts: { path: 'inventory/topology.sh', note: 'reads every host file' } },
  { path: 'tofu/clusters/', note: 'VMs and DNS per cluster', layer: 'node', perCluster: { path: '<cluster>/' } },
  { path: 'talos/', note: 'machine config patches per cluster', layer: 'node', perCluster: { path: '<cluster>/patches/' } },
  { path: 'kubernetes/clusters/', note: 'Flux entry point per cluster', layer: 'platform', perCluster: { path: '<cluster>/cluster-vars.yaml', note: 'rendered' } },
  { path: 'kubernetes/infrastructure/', note: 'Cilium, Envoy, TopoLVM, CNPG, cert-manager', layer: 'platform', perCluster: { path: 'controllers/<cluster>/topolvm/', note: 'rendered' } },
  { path: 'kubernetes/apps/', note: 'what each cluster runs', layer: 'apps', perCluster: { path: '<cluster>/' } },
  { path: 'dashboards/', note: 'Grafana dashboards as code', layer: 'apps' },
  { path: 'accounts/', note: 'provider credentials, SOPS-encrypted', layer: 'host' },
  { path: 'scripts/check', note: 'checks keep every derived file in step', layer: 'rules' },
  { path: 'tests/', note: 'script, Talos and host-VM tests', layer: 'rules' },
  { path: 'design/', note: 'the rules, each naming its check', layer: 'rules' },
  { path: 'docs/', note: 'runbooks, procedures, troubleshooting', layer: 'rules' },
];

export const derivedPath = (dir: Annotation, derived: Derived, cluster?: string): string =>
  `${dir.path}${derived.path.replace('<cluster>', cluster ?? '')}`;

export function annotatedPaths(clusters: string[]): string[] {
  const paths: string[] = ['topology/'];
  for (const dir of annotations) {
    paths.push(dir.path);
    if (dir.forHosts) paths.push(derivedPath(dir, dir.forHosts));
    if (dir.perCluster) for (const cluster of clusters) paths.push(derivedPath(dir, dir.perCluster, cluster));
  }
  return paths;
}
