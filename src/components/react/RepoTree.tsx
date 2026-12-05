import { clusterClass, declared, dirs, layerLabel, type Declared } from './repoTree';
import './diagrams.css';

const groups: { label: string; kind: Declared['kind'] }[] = [
  { label: 'hosts/', kind: 'host' },
  { label: 'clusters/', kind: 'cluster' },
  { label: 'vswitches/', kind: 'vswitch' },
];

type Props = { selected: Declared | null; onSelect: (d: Declared) => void };

export default function RepoTree({ selected, onSelect }: Props) {

  return (
    <div className="repo">
      <div className="repo-tree" role="tree" aria-label="autark8s repository">
        <div className="tree-root">autark8s/</div>
        <div className="tree-dir tree-declare">
          <span className="tree-name">topology/</span>
          <span className="tree-layer l-declare">{layerLabel.declare}</span>
        </div>
        {groups.map((g) => (
          <div key={g.kind} className="tree-group">
            <div className="tree-sub">{g.label}</div>
            {declared
              .filter((d) => d.kind === g.kind)
              .map((d) => (
                <button
                  key={d.path}
                  type="button"
                  role="treeitem"
                  className={`tree-file ${d.kind === 'cluster' ? clusterClass[d.clusters[0]] : ''}`}
                  aria-selected={selected?.path === d.path}
                  onClick={() => onSelect(d)}
                >
                  {d.kind === 'cluster' && <span className="swatch" aria-hidden="true" />}
                  {d.path.split('/').pop()}
                </button>
              ))}
          </div>
        ))}

        {dirs.map((dir) => {
          const derived = !selected
            ? []
            : selected.kind === 'host'
              ? [
                  ...(dir.forHosts ? [{ text: dir.forHosts, cls: '' }] : []),
                  ...(dir.perCluster && dir.layer === 'node' ? selected.clusters.map((c) => ({ text: dir.perCluster!(c), cls: clusterClass[c] })) : []),
                ]
              : dir.perCluster
                ? selected.clusters.map((c) => ({ text: dir.perCluster!(c), cls: clusterClass[c] }))
                : [];
          return (
            <div key={dir.path} className="tree-dir" data-hit={derived.length > 0 || undefined}>
              <span className="tree-name">{dir.path}</span>
              <span className="tree-note">{dir.note}</span>
              <span className={`tree-layer l-${dir.layer}`}>{layerLabel[dir.layer]}</span>
              {derived.map((d) => (
                <div key={d.text} className={`tree-derived ${d.cls}`}>
                  {d.text}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <p className="repo-caption">The autark8s source repository with its example topology. A project made by <code>autark8s init</code> is much smaller.</p>
    </div>
  );
}

export function RepoFile({ selected }: { selected: Declared | null }) {
  return (
    <div className="repo-file" aria-live="polite">
      <div className="repo-file-head">{selected?.path ?? 'topology/'}</div>
      {selected ? (
        <>
          <pre className="repo-yaml">{selected.yaml}</pre>
          <p className="repo-derives">{selected.derives}</p>
        </>
      ) : (
        <p className="repo-derives">Select a file to see what it declares and what is derived from it.</p>
      )}
    </div>
  );
}
