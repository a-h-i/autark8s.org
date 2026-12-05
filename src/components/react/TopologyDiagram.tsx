import { useState } from 'react';
import type { DeclaredFile, Topology, TopologyHost } from '../../../scripts/content/topology';
import RepoTree, { derivesFor, RepoFile } from './RepoTree';
import { clusterClass } from './clusters';
import './diagrams.css';

const idleNote = 'Each cluster is a set of VMs on the hosts it lists. There is no control plane above them to fail. Select a cluster, a host or a file.';

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
const are = (names: string[]) => (names.length > 1 ? 'are' : 'is');

function clusterNote(cluster: string, clusters: string[]): string {
  const others = clusters.filter((c) => c !== cluster);
  const rest = others.length ? ` ${list(others)} keep${others.length > 1 ? '' : 's'} running.` : '';
  return `Losing ${cluster} takes only its own VMs down.${rest}`;
}

function failureLine(host: TopologyHost, hosts: TopologyHost[], clusters: string[]): string {
  const total = (cluster: string) => hosts.reduce((n, h) => n + (h.vms.find((vm) => vm.cluster === cluster)?.count ?? 0), 0);
  const down = host.vms.filter((vm) => vm.count === total(vm.cluster)).map((vm) => vm.cluster);
  const partial = host.vms.filter((vm) => vm.count < total(vm.cluster)).map((vm) => vm.cluster);
  const untouched = clusters.filter((c) => !host.vms.some((vm) => vm.cluster === c));
  return [
    down.length ? `${list(down)} go${down.length > 1 ? '' : 'es'} down with it: ${down.length > 1 ? 'they run' : 'it runs'} on ${host.name} alone.` : '',
    partial.length ? `${list(partial)} lose${partial.length > 1 ? '' : 's'} VMs.` : '',
    untouched.length ? `${list(untouched)} ${are(untouched)} untouched.` : '',
  ].filter(Boolean).join(' ');
}

const pinningLine = (host: TopologyHost) =>
  host.exclusiveThreads ? `${host.exclusiveThreads} threads exclusive for pinned VMs, ${host.threads - host.exclusiveThreads} shared` : `${host.threads} threads, all shared`;

export default function TopologyDiagram({ topology }: { topology: Topology }) {
  const { clusters, hosts, files } = topology;
  const fileFor = (name: string) => files.find((f) => f.name === name)!;
  const [selected, setSelected] = useState<DeclaredFile | null>(files.find((f) => f.kind === 'cluster') ?? null);

  const select = (name: string) => setSelected((s) => (s?.name === name ? null : fileFor(name)));
  const focus = selected && selected.kind !== 'host' ? selected.clusters : null;
  const host = selected?.kind === 'host' ? hosts.find((h) => h.name === selected.name) : undefined;
  const note = selected?.kind === 'cluster' ? clusterNote(selected.name, clusters) : host ? null : selected?.kind === 'vswitch' ? derivesFor.vswitch : idleNote;

  return (
    <div className="topo topo-split">
      <div className="topo-hosts">
        <div className="topo-head">
          <p className="topo-title">Hosts × peer clusters</p>
          <div className="legend" role="group" aria-label="Clusters">
            {clusters.map((c) => (
              <button key={c} type="button" className={`legend-item ${clusterClass(clusters, c)}`} aria-pressed={selected?.name === c} onClick={() => select(c)}>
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
                <span className="host-meta">{h.threads} threads · {h.memoryGiB} GiB</span>
              </button>
              <div className="vms">
                {h.vms.map((vm) => (
                  <button
                    key={vm.cluster}
                    type="button"
                    className={`vm ${clusterClass(clusters, vm.cluster)}`}
                    data-dim={(focus && !focus.includes(vm.cluster)) || undefined}
                    aria-pressed={selected?.name === vm.cluster}
                    onClick={() => select(vm.cluster)}
                  >
                    <span className="vm-name">
                      {vm.cluster}
                      {vm.count > 1 && <span className="vm-count"> ×{vm.count}</span>}
                    </span>
                    <span className="vm-size">
                      {vm.vcpu} vCPU · {vm.memoryGiB} GiB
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
              <div><dt>CPU</dt><dd>{host && pinningLine(host)}</dd></div>
              <div><dt>Storage</dt><dd>{host?.storage}</dd></div>
              <div><dt>If it fails</dt><dd>{host && failureLine(host, hosts, clusters)}</dd></div>
            </dl>
          )}
        </div>

        <RepoFile selected={selected} />
      </div>

      <div className="topo-repo">
        <p className="topo-title">Repository</p>
        <RepoTree files={files} clusters={clusters} selected={selected} onSelect={(d) => select(d.name)} />
      </div>
    </div>
  );
}
