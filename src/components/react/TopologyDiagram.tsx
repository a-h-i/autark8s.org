import { useState } from 'react';
import RepoTree, { RepoFile } from './RepoTree';
import { clusterClass, declared, type Cluster, type Declared } from './repoTree';
import './diagrams.css';

const clusterNames: Cluster[] = ['observability', 'ci', 'example-forgejo'];

const clusterNote: Record<Cluster, string> = {
  observability: 'Losing observability leaves ci and example-forgejo running; only the dashboards go quiet.',
  ci: 'Losing ci leaves observability and example-forgejo untouched. It drops a build queue, not a running workload.',
  'example-forgejo': 'Losing example-forgejo takes only its own VMs down. observability keeps watching and ci keeps building.',
};

type Vm = { cluster: Cluster; vms: number; vcpu: number; gib: number };

const hosts: { name: string; spec: string; vms: Vm[]; pinning: string; storage: string; failure: string }[] = [
  {
    name: 'host-1',
    spec: '32 threads · 128 GB',
    vms: [
      { cluster: 'observability', vms: 1, vcpu: 4, gib: 24 },
      { cluster: 'ci', vms: 3, vcpu: 26, gib: 70 },
    ],
    pinning: '4 threads exclusive for pinned VMs, 28 shared',
    storage: 'two NVMe drives, LUKS, volume groups vms and data',
    failure: 'ci goes down with it: it runs on host-1 alone. observability loses a worker; example-forgejo is untouched.',
  },
  {
    name: 'host-2',
    spec: '16 threads · 64 GB',
    vms: [
      { cluster: 'observability', vms: 2, vcpu: 10, gib: 30 },
      { cluster: 'example-forgejo', vms: 1, vcpu: 4, gib: 12 },
    ],
    pinning: '16 threads, all shared',
    storage: 'one NVMe drive, LUKS, volume group vms',
    failure: 'observability loses its control plane; example-forgejo loses a worker. ci is untouched.',
  },
  {
    name: 'host-3',
    spec: '16 threads · 64 GB',
    vms: [{ cluster: 'example-forgejo', vms: 2, vcpu: 6, gib: 18 }],
    pinning: '16 threads, all shared',
    storage: 'one SATA SSD, LUKS, volume group vms',
    failure: 'example-forgejo loses its control plane. observability and ci are untouched.',
  },
];

const idleNote = 'Each cluster is a set of VMs on the hosts it lists. There is no control plane above them to fail. Select a cluster, a host or a file.';
const fileFor = (name: string) => declared.find((d) => d.name === name)!;

export default function TopologyDiagram() {
  const [selected, setSelected] = useState<Declared | null>(fileFor('ci'));

  const select = (name: string) => setSelected((s) => (s?.name === name ? null : fileFor(name)));
  const focus = selected && selected.kind !== 'host' ? selected.clusters : null;
  const host = selected?.kind === 'host' ? hosts.find((h) => h.name === selected.name) : undefined;
  const note = selected?.kind === 'cluster' ? clusterNote[selected.clusters[0]] : host ? null : selected?.kind === 'vswitch' ? selected.derives : idleNote;

  return (
    <div className="topo topo-split">
      <div className="topo-hosts">
        <div className="topo-head">
          <p className="topo-title">Hosts × peer clusters</p>
          <div className="legend" role="group" aria-label="Clusters">
            {clusterNames.map((c) => (
              <button key={c} type="button" className={`legend-item ${clusterClass[c]}`} aria-pressed={selected?.name === c} onClick={() => select(c)}>
                <span className="swatch" aria-hidden="true" />
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="hosts">
          {hosts.map((h) => (
            <section key={h.name} className="host" aria-label={h.name} data-active={host?.name === h.name || undefined}>
              <button type="button" className="host-head" aria-pressed={host?.name === h.name} onClick={() => select(h.name)}>
                <span className="host-name">{h.name}</span>
                <span className="host-meta">{h.spec}</span>
              </button>
              <div className="vms">
                {h.vms.map((vm) => (
                  <button
                    key={vm.cluster}
                    type="button"
                    className={`vm ${clusterClass[vm.cluster]}`}
                    data-dim={(focus && !focus.includes(vm.cluster)) || undefined}
                    aria-pressed={selected?.name === vm.cluster}
                    onClick={() => select(vm.cluster)}
                  >
                    <span className="vm-name">
                      {vm.cluster}
                      {vm.vms > 1 && <span className="vm-count"> ×{vm.vms}</span>}
                    </span>
                    <span className="vm-size">
                      {vm.vcpu} vCPU · {vm.gib} GiB
                    </span>
                  </button>
                ))}
              </div>
              <div className="host-foot">libvirt/KVM · LUKS</div>
            </section>
          ))}
        </div>

        <div className="topo-note" aria-live="polite">
          {note ?? (
            <dl className="host-detail">
              <div><dt>CPU</dt><dd>{host?.pinning}</dd></div>
              <div><dt>Storage</dt><dd>{host?.storage}</dd></div>
              <div><dt>If it fails</dt><dd>{host?.failure}</dd></div>
            </dl>
          )}
        </div>

        <RepoFile selected={selected} />
      </div>

      <div className="topo-repo">
        <p className="topo-title">Repository</p>
        <RepoTree selected={selected} onSelect={(d) => select(d.name)} />
      </div>
    </div>
  );
}
