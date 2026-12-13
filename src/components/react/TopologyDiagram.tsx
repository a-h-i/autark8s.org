import { useState, type CSSProperties } from 'react';
import type { DeclaredFile, Topology } from '../../../scripts/content/topology';
import type { Stack } from '../../../scripts/content/stack';
import RepoTree, { RepoFile } from './RepoTree';
import { clusterNote, failureLine, pinningLine } from '../../../scripts/content/failure';
import { clusterClass } from './clusters';
import StackStrip from './StackStrip';
import { hostColumns } from './hostColumns';
import { AnimatedSize } from './useAnimatedSize';
import './diagrams.css';

const idleNote =
  'Each cluster is a set of VMs on the hosts it lists. There is no control plane above them to fail. Select a cluster, a host or a file.';

const REFERENCE = 'https://github.com/a-h-i/autark8s/tree';

export default function TopologyDiagram({ topology, stack, tag }: { topology: Topology; stack: Stack; tag: string }) {
  const { clusters, hosts, files } = topology;
  const fileFor = (name: string) => files.find((f) => f.name === name)!;
  const [selected, setSelected] = useState<DeclaredFile | null>(files.find((f) => f.kind === 'cluster') ?? null);

  const [chosen, setChosen] = useState(false);
  const select = (name: string) => {
    setChosen(true);
    setSelected((s) => (s?.name === name ? null : fileFor(name)));
  };
  const focus = selected && selected.kind !== 'host' ? selected.clusters : null;
  const host = selected?.kind === 'host' ? hosts.find((h) => h.name === selected.name) : undefined;
  const note =
    selected?.kind === 'cluster'
      ? clusterNote(selected.name, clusters)
      : host || selected?.kind === 'vswitch'
        ? null
        : idleNote;

  return (
    <div className="topo">
      <div className="topo-split">
        <div className="topo-hosts">
          <div className="topo-head">
            <p className="topo-title">Hosts × peer clusters</p>
            <div className="legend" role="group" aria-label="Clusters">
              {clusters.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`legend-item ${clusterClass(clusters, c)}`}
                  aria-pressed={selected?.name === c}
                  onClick={() => select(c)}
                >
                  <span className="swatch" aria-hidden="true" />
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="hosts" style={{ '--host-columns': hostColumns(hosts.length) } as CSSProperties}>
            {hosts.map((h) => (
              <section
                key={h.name}
                className="host"
                aria-label={h.name}
                data-active={host?.name === h.name || undefined}
              >
                <button
                  type="button"
                  className="host-head"
                  aria-pressed={host?.name === h.name}
                  onClick={() => select(h.name)}
                >
                  <span className="host-name">{h.name}</span>
                  <span className="host-meta">
                    {h.threads} threads · {h.memoryGiB} GiB
                  </span>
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

          <AnimatedSize className="topo-note" aria-live="polite">
            <div key={host?.name ?? 'note'} className="fade-in">
              {host ? (
                <dl className="host-detail">
                  <div>
                    <dt>CPU</dt>
                    <dd>{pinningLine(host)}</dd>
                  </div>
                  <div>
                    <dt>Storage</dt>
                    <dd>{host.storage}</dd>
                  </div>
                  <div>
                    <dt>If it fails</dt>
                    <dd>{failureLine(host, hosts, clusters)}</dd>
                  </div>
                </dl>
              ) : (
                note
              )}
            </div>
          </AnimatedSize>

          <RepoFile selected={selected} />
        </div>

        <div className="topo-repo">
          <div className="topo-repo-head">
            <p className="topo-title">Repository</p>
            <a className="topo-source" href={`${REFERENCE}/${tag}/examples/reference`}>
              examples/reference @ {tag} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <RepoTree files={files} clusters={clusters} selected={selected} onSelect={(d) => select(d.name)} />
        </div>
      </div>
      <StackStrip stack={stack} selected={chosen ? selected : null} />
    </div>
  );
}
