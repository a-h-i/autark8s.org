import type { DeclaredFile } from '../../../scripts/content/topology';
import { annotations, layerLabel } from '../../data/repo-tree';
import { clusterClass } from './clusters';
import { AnimatedSize } from './useAnimatedSize';
import './diagrams.css';

const groups: { label: string; kind: DeclaredFile['kind'] }[] = [
  { label: 'hosts/', kind: 'host' },
  { label: 'clusters/', kind: 'cluster' },
  { label: 'vswitches/', kind: 'vswitch' },
];

type Props = {
  files: DeclaredFile[];
  clusters: string[];
  selected: DeclaredFile | null;
  onSelect: (d: DeclaredFile) => void;
};

export default function RepoTree({ files, clusters, selected, onSelect }: Props) {
  return (
    <div className="repo">
      <AnimatedSize outerClassName="repo-tree" className="repo-tree-body" role="tree" aria-label="reference project">
        <div className="tree-root">reference/</div>
        <div className="tree-dir tree-declare">
          <span className="tree-name">topology/</span>
          <span className="tree-layer l-declare">{layerLabel.declare}</span>
        </div>
        {groups.map((g) => (
          <div key={g.kind} className="tree-group">
            <div className="tree-sub">{g.label}</div>
            {files
              .filter((d) => d.kind === g.kind)
              .map((d) => (
                <button
                  key={d.path}
                  type="button"
                  role="treeitem"
                  className={`tree-file ${d.kind === 'cluster' ? clusterClass(clusters, d.name) : ''}`}
                  aria-selected={selected?.path === d.path}
                  onClick={() => onSelect(d)}
                >
                  {d.kind === 'cluster' && <span className="swatch" aria-hidden="true" />}
                  {d.path.split('/').pop()}
                </button>
              ))}
          </div>
        ))}

        {annotations.map((dir) => {
          const forCluster = (c: string) =>
            (dir.perCluster ?? [])
              .filter((d) => selected?.kind !== 'vswitch' || d.vswitch)
              .map((d) => ({
                text: d.path.replace('<cluster>', c) + (d.note ? `  ${d.note}` : ''),
                cls: clusterClass(clusters, c),
                layer: d.layer,
              }));
          const forHost = (name: string) =>
            dir.forHosts
              ? [{ text: dir.forHosts.path.replace('<host>', name), cls: '', layer: dir.forHosts.layer }]
              : [];
          const derived = !selected
            ? []
            : selected.kind === 'host'
              ? [...forHost(selected.name), ...(dir.layer === 'node' ? selected.clusters.flatMap(forCluster) : [])]
              : selected.clusters.flatMap(forCluster);
          return (
            <div key={dir.path} className="tree-dir" data-hit={derived.length > 0 || undefined}>
              <span className="tree-name">{dir.path}</span>
              <span className="tree-note">{dir.note}</span>
              {dir.layer && <span className={`tree-layer l-${dir.layer}`}>{layerLabel[dir.layer]}</span>}
              {derived.map((d) => (
                <div key={d.text} className={`tree-derived fade-in ${d.cls}`}>
                  {d.text}
                  {d.layer && d.layer !== dir.layer && (
                    <span className={`tree-layer tree-layer-inline l-${d.layer}`}>{layerLabel[d.layer]}</span>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </AnimatedSize>

      <p className="repo-caption">
        autark8s&apos;s reference project: what an adopter&apos;s repository holds. The platform&apos;s parts come from
        autark8s releases.
      </p>
    </div>
  );
}

export const derivesFor: Record<DeclaredFile['kind'], string> = {
  host: 'Ansible configures the host from it; every cluster with a VM here places that VM on its cores and volume groups.',
  cluster:
    'Its VMs, Talos configs, network and storage classes are derived from this file; Flux runs what kubernetes/ lists for it.',
  vswitch: 'Each listed cluster gets the VLAN and the public addresses it may hand out.',
};

export function RepoFile({ selected }: { selected: DeclaredFile | null }) {
  return (
    <AnimatedSize outerClassName="repo-file" aria-live="polite">
      <div className="repo-file-head">{selected?.path ?? 'topology/'}</div>
      <div key={selected?.path ?? 'none'} className="fade-in">
        {selected ? (
          <>
            <div className="repo-yaml" dangerouslySetInnerHTML={{ __html: selected.html }} />
            <p className="repo-derives">{derivesFor[selected.kind]}</p>
          </>
        ) : (
          <p className="repo-derives">Select a file to see what it declares and what is derived from it.</p>
        )}
      </div>
    </AnimatedSize>
  );
}
