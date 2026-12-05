// Taken from the autark8s repository's example topology; the real site generates it at build time.

export type Layer = 'declare' | 'host' | 'node' | 'platform' | 'apps' | 'rules';
export type Cluster = 'observability' | 'ci' | 'example-forgejo';

export const layerLabel: Record<Layer, string> = {
  declare: 'you declare',
  host: 'Host',
  node: 'Node',
  platform: 'Platform',
  apps: 'Apps',
  rules: 'Rules',
};

export const clusterClass: Record<Cluster, string> = {
  observability: 'c-a',
  ci: 'c-b',
  'example-forgejo': 'c-c',
};

export type Declared = {
  path: string;
  kind: 'host' | 'cluster' | 'vswitch';
  name: string;
  yaml: string;
  clusters: Cluster[];
  derives: string;
};

export const declared: Declared[] = [
  {
    path: 'topology/hosts/host-1.yaml',
    kind: 'host',
    name: 'host-1',
    clusters: ['observability', 'ci'],
    derives: 'Ansible configures the host from it; every cluster with a VM here places that VM on its cores and volume groups.',
    yaml: `name: host-1
region: fsn1.hetzner
address: 198.51.100.10
libvirt_uri: qemu+ssh://root@198.51.100.10/system
reserve_mib: 8192
lock_memory: true
cpus:
  exclusive: [0, 1, 16, 17]
  shared: [2, 3, 4, 5, …, 31]
storage:
  system: { on: nvme-…0001, root_gib: 40, encrypted: true }
  volume_groups:
    vms:  { on: nvme-…0001, size_gib: 853, encrypted: true }
    data: { on: nvme-…0002, encrypted: true }`,
  },
  {
    path: 'topology/hosts/host-2.yaml',
    kind: 'host',
    name: 'host-2',
    clusters: ['observability', 'example-forgejo'],
    derives: 'Ansible configures the host from it; every cluster with a VM here places that VM on its cores and volume groups.',
    yaml: `name: host-2
region: fsn1.hetzner
address: 198.51.100.11
libvirt_uri: qemu+ssh://root@198.51.100.11/system
reserve_mib: 6144
lock_memory: true
cpus:
  exclusive: []
  shared: [0, 1, 2, …, 15]
storage:
  system: { on: nvme-…0003, root_gib: 40, encrypted: true }
  volume_groups:
    vms: { on: nvme-…0003, encrypted: true }`,
  },
  {
    path: 'topology/hosts/host-3.yaml',
    kind: 'host',
    name: 'host-3',
    clusters: ['example-forgejo'],
    derives: 'Ansible configures the host from it; every cluster with a VM here places that VM on its cores and volume groups.',
    yaml: `name: host-3
region: fsn1.hetzner
address: 198.51.100.12
libvirt_uri: qemu+ssh://root@198.51.100.12/system
reserve_mib: 6144
lock_memory: true
cpus:
  exclusive: []
  shared: [0, 1, 2, …, 15]
storage:
  system: { on: ata-…0004, root_gib: 40, encrypted: true }
  volume_groups:
    vms: { on: ata-…0004, encrypted: true }`,
  },
  {
    path: 'topology/clusters/observability.yaml',
    kind: 'cluster',
    name: 'observability',
    clusters: ['observability'],
    derives: 'Its VMs, Talos configs, network and storage classes are derived from this file; Flux runs what kubernetes/ lists for it.',
    yaml: `name: observability
id: 1
talos_version: v1.14.7
kubernetes_version: v1.37.3
api_hostname: k8s.observability.infra.example.com
hosts: [host-1, host-2]
node_pools:
  controlplane:
    role: controlplane
    nodes:
      observability-cp-1:
        { host: host-2, vcpu: 2, cpu_pool: shared,
          memory_mib: 6144, storage_pool: vms,
          system_disk_gib: 20, ip_last_octet: 10 }
  …`,
  },
  {
    path: 'topology/clusters/ci.yaml',
    kind: 'cluster',
    name: 'ci',
    clusters: ['ci'],
    derives: 'Its VMs, Talos configs, network and storage classes are derived from this file; Flux runs what kubernetes/ lists for it.',
    yaml: `name: ci
id: 2
talos_version: v1.14.7
kubernetes_version: v1.37.3
api_hostname: k8s.ci.infra.example.com
hosts: [host-1]
node_pools:
  controlplane:
    role: controlplane
    nodes:
      ci-cp-1:
        { host: host-1, vcpu: 2, cpu_pool: exclusive,
          memory_mib: 6144, storage_pool: vms,
          system_disk_gib: 20, ip_last_octet: 10 }
  runners:
    role: worker
    taints: [{ key: autark8s.org/pool, value: runners }]
    nodes:
      ci-runners:
        { host: host-1, vcpu: 16, cpu_pool: shared,
          memory_mib: 49152,
          data_disks: { data: { gib: 300, storage_pool: data } } }`,
  },
  {
    path: 'topology/clusters/example-forgejo.yaml',
    kind: 'cluster',
    name: 'example-forgejo',
    clusters: ['example-forgejo'],
    derives: 'Its VMs, Talos configs, network and storage classes are derived from this file; Flux runs what kubernetes/ lists for it.',
    yaml: `name: example-forgejo
id: 3
talos_version: v1.14.7
kubernetes_version: v1.37.3
api_hostname: k8s.example-forgejo.infra.example.com
hosts: [host-2, host-3]
node_pools:
  …`,
  },
  {
    path: 'topology/vswitches/ingress.yaml',
    kind: 'vswitch',
    name: 'ingress',
    clusters: ['observability', 'example-forgejo'],
    derives: 'Each listed cluster gets the VLAN and the public addresses it may hand out.',
    yaml: `name: ingress
vlan: 4000
subnets:
  - { ip: "192.0.2.0", mask: 29, gateway: "192.0.2.1" }
clusters:
  observability:   { addresses: [{ ip: "192.0.2.2", prefix: 32 }] }
  example-forgejo: { addresses: [{ ip: "192.0.2.3", prefix: 32 }] }`,
  },
];

export type Dir = {
  path: string;
  note: string;
  layer: Layer;
  // Per-cluster subdirectories revealed when a declared file touches that cluster.
  perCluster?: (c: Cluster) => string;
  // Shown for any selected host file.
  forHosts?: string;
};

export const dirs: Dir[] = [
  { path: 'ansible/', note: 'hosts: OS, LUKS, libvirt, nftables', layer: 'host', forHosts: 'inventory/topology.sh  reads every host file' },
  { path: 'tofu/clusters/', note: 'VMs and DNS per cluster', layer: 'node', perCluster: (c) => `${c}/` },
  { path: 'talos/', note: 'machine config patches per cluster', layer: 'node', perCluster: (c) => `${c}/patches/` },
  { path: 'kubernetes/clusters/', note: 'Flux entry point per cluster', layer: 'platform', perCluster: (c) => `${c}/cluster-vars.yaml  rendered` },
  { path: 'kubernetes/infrastructure/', note: 'Cilium, Envoy, TopoLVM, CNPG, cert-manager', layer: 'platform', perCluster: (c) => `controllers/${c}/topolvm/  rendered` },
  { path: 'kubernetes/apps/', note: 'what each cluster runs', layer: 'apps', perCluster: (c) => `${c}/` },
  { path: 'dashboards/', note: 'Grafana dashboards as code', layer: 'apps' },
  { path: 'accounts/', note: 'provider credentials, SOPS-encrypted', layer: 'host' },
  { path: 'scripts/check', note: '27 checks keep every derived file in step', layer: 'rules' },
  { path: 'tests/', note: 'script, Talos and host-VM tests', layer: 'rules' },
  { path: 'design/', note: 'the rules, each naming its check', layer: 'rules' },
  { path: 'docs/', note: 'runbooks, procedures, troubleshooting', layer: 'rules' },
];
