import { Fragment, useId, useRef, useState, type KeyboardEvent } from 'react';
import { failureLine, pinningLine } from '../../../scripts/content/failure';
import type { Flows, HighlightedFlow } from '../../../scripts/content/flows';
import type { Topology } from '../../../scripts/content/topology';
import './flows.css';

type StepKey = 'command' | 'diff' | 'push' | 'cluster';

const STEP_META: { key: StepKey; label: string }[] = [
  { key: 'command', label: 'One command' },
  { key: 'diff', label: 'Your repo' },
  { key: 'push', label: 'Push' },
  { key: 'cluster', label: 'The cluster' },
];

type TabItem =
  | { id: string; label: string; badge?: string; kind: 'flow'; flow: HighlightedFlow }
  | { id: string; label: string; kind: 'host' };

function moveTabFocus(
  e: KeyboardEvent<HTMLButtonElement>,
  count: number,
  current: number,
  onPick: (i: number) => void,
) {
  let next: number | null = null;
  if (e.key === 'ArrowRight') next = (current + 1) % count;
  else if (e.key === 'ArrowLeft') next = (current - 1 + count) % count;
  else if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = count - 1;
  if (next === null) return;
  e.preventDefault();
  onPick(next);
  const parent = e.currentTarget.parentElement;
  const target = parent?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
  if (target) {
    target.focus();
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function FilePath({ path }: { path: string }) {
  const parts = path.split('/');
  const file = parts.pop() ?? path;
  return (
    <span className="lf-file-path">
      {parts.length > 0 && (
        <span className="lf-file-dir">
          {parts.map((seg, i) => (
            <Fragment key={`${i}-${seg}`}>
              {seg}/<wbr />
            </Fragment>
          ))}
        </span>
      )}
      <span className="lf-file-name">{file}</span>
    </span>
  );
}

function FlowStepBody({ flow, step }: { flow: HighlightedFlow; step: StepKey }) {
  if (step === 'command') {
    return (
      <div className="lf-code-window">
        <div className="lf-code-bar">
          <span>Working tree</span>
          <span className="lf-code-tag">autark8s CLI</span>
        </div>
        <div className="lf-shiki lf-shiki-cmd" dangerouslySetInnerHTML={{ __html: flow.steps.command.cmdHtml }} />
        {flow.steps.command.stdoutHtml && (
          <div className="lf-shiki lf-shiki-out" dangerouslySetInnerHTML={{ __html: flow.steps.command.stdoutHtml }} />
        )}
      </div>
    );
  }
  if (step === 'diff') {
    return (
      <div className="lf-diff-split">
        <div className="lf-file-list">
          <p className="lf-file-head">Changed files</p>
          <ul>
            {flow.steps.diff.files.map((f) => (
              <li key={f.path} className={f.status === 'A' ? 'is-added' : 'is-modified'}>
                <FilePath path={f.path} />
                <span className="lf-file-badge">{f.status}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="lf-code-window">
          <div className="lf-code-bar">
            <span>git diff</span>
            <span className="lf-code-tag">
              {flow.steps.diff.files.length} {flow.steps.diff.files.length === 1 ? 'file' : 'files'}
            </span>
          </div>
          <div className="lf-shiki lf-shiki-diff" dangerouslySetInnerHTML={{ __html: flow.steps.diff.patchHtml }} />
        </div>
      </div>
    );
  }
  if (step === 'push') {
    return (
      <div className="lf-code-window">
        <div className="lf-code-bar">
          <span>Working tree</span>
          <span className="lf-code-tag">git push</span>
        </div>
        <div className="lf-shiki lf-shiki-cmd" dangerouslySetInnerHTML={{ __html: flow.steps.push.cmdHtml }} />
      </div>
    );
  }
  return (
    <div className="lf-cluster-outcome">
      <div className="lf-comp-row">
        {flow.steps.cluster.components.map((c) => (
          <span key={c.id} className="lf-comp-pill">
            <strong>{c.label}</strong>
            <span className="lf-comp-layer">{c.layer}</span>
          </span>
        ))}
      </div>
      <div className="lf-resource-wrap" tabIndex={0} role="region" aria-label="Reconciled resources">
        <table className="lf-resource-table">
          <thead>
            <tr>
              <th>Kind</th>
              <th>Name</th>
              <th>Namespace</th>
            </tr>
          </thead>
          <tbody>
            {flow.steps.cluster.resources.map((r) => (
              <tr key={`${r.kind}/${r.namespace}/${r.name}`}>
                <td>
                  <code>{r.kind}</code>
                </td>
                <td>{r.name}</td>
                <td className="lf-ns">{r.namespace || 'cluster-scoped'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LoseHostPanel({ topology, tag }: { topology: Topology; tag: string }) {
  const [failedName, setFailedName] = useState<string>(topology.hosts[0]?.name ?? '');
  const failedHost = topology.hosts.find((h) => h.name === failedName) ?? topology.hosts[0];
  const colorVar = (cluster: string) => {
    const idx = topology.clusters.indexOf(cluster);
    return `var(--cluster-${String.fromCharCode(97 + (idx % 3))})`;
  };

  return (
    <div className="lf-panel-inner">
      <div className="lf-header-row">
        <p className="lf-summary">
          Each cluster is a set of Talos VMs on the hosts it lists—no management cluster above them. Select a host to
          inspect the blast radius if it goes offline.
        </p>
        <span className="lf-provenance">Generated topology · {tag}</span>
      </div>

      <div className="lf-host-grid" role="group" aria-label="Simulate losing a host">
        {topology.hosts.map((host) => {
          const isFailed = failedHost?.name === host.name;
          return (
            <button
              key={host.name}
              type="button"
              className={`lf-host-card${isFailed ? ' is-failed' : ''}`}
              aria-pressed={isFailed}
              onClick={() => setFailedName(host.name)}
            >
              <div className="lf-host-head">
                <span className="lf-host-name">{host.name}</span>
                <span className="lf-host-state">{isFailed ? 'Offline' : 'Healthy'}</span>
              </div>
              <div className="lf-host-spec">
                {host.memoryGiB} GiB RAM · {pinningLine(host)}
              </div>
              <div className="lf-host-vms">
                {host.vms.length === 0 ? (
                  <span className="lf-vm-empty">No VMs placed</span>
                ) : (
                  host.vms.map((vm) => (
                    <span
                      key={vm.cluster}
                      className={`lf-vm-chip${isFailed ? ' is-dim' : ''}`}
                      style={{ borderInlineStartColor: colorVar(vm.cluster) }}
                    >
                      {vm.cluster} · {vm.count} {vm.count === 1 ? 'VM' : 'VMs'}
                      {vm.controlPlane > 0 ? ` (${vm.controlPlane} CP)` : ''}
                    </span>
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>

      {failedHost && (
        <div className="lf-blast-note" aria-live="polite">
          <span className="lf-blast-label">If {failedHost.name} goes down:</span>{' '}
          <span>{failureLine(failedHost, topology.hosts, topology.clusters)}</span>
        </div>
      )}
    </div>
  );
}

export default function LandingFlows({ flows, topology, tag }: { flows: Flows; topology: Topology; tag: string }) {
  const baseId = useId();
  const tabs: TabItem[] = [
    ...(flows.absent
      ? []
      : flows.flows.map((flow): TabItem => ({
          id: flow.id,
          label: flow.label,
          badge: flow.badge,
          kind: 'flow',
          flow,
        }))),
    { id: 'lose-a-host', label: 'Lose a host', kind: 'host' },
  ];

  const [tabIdx, setTabIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const prevStepRef = useRef<HTMLButtonElement>(null);
  const nextStepRef = useRef<HTMLButtonElement>(null);

  const safeTabIdx = Math.min(tabIdx, tabs.length - 1);
  const activeTab = tabs[safeTabIdx];
  const selectTab = (i: number) => {
    setTabIdx(i);
    setStepIdx(0);
  };

  return (
    <div className="lf-frame">
      <div className="lf-tablist" role="tablist" aria-label="Day-two platform workflows">
        {tabs.map((tab, i) => {
          const selected = i === safeTabIdx;
          return (
            <button
              key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              className="lf-tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(i)}
              onKeyDown={(e) => moveTabFocus(e, tabs.length, safeTabIdx, selectTab)}
            >
              <span>{tab.label}</span>
              {tab.kind === 'flow' && tab.badge && <span className="lf-badge">{tab.badge}</span>}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-labelledby={`${baseId}-tab-${activeTab.id}`}>
        {activeTab.kind === 'host' ? (
          <LoseHostPanel topology={topology} tag={tag} />
        ) : (
          <div className="lf-panel-inner">
            <div className="lf-header-row">
              <p className="lf-summary">{activeTab.flow.summary}</p>
              <span className="lf-provenance">Generated flow · {tag}</span>
            </div>

            <div className="lf-step-rail" role="tablist" aria-label="Workflow steps">
              {STEP_META.map((step, i) => {
                const selected = i === stepIdx;
                return (
                  <button
                    key={step.key}
                    id={`${baseId}-step-${step.key}`}
                    type="button"
                    role="tab"
                    className="lf-step-btn"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setStepIdx(i)}
                    onKeyDown={(e) => moveTabFocus(e, STEP_META.length, stepIdx, setStepIdx)}
                  >
                    <span className="lf-step-idx">0{i + 1}</span>
                    <span className="lf-step-name">{step.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="lf-stage" role="tabpanel" aria-labelledby={`${baseId}-step-${STEP_META[stepIdx].key}`}>
              <div className="lf-stage-head">
                <p className="lf-stage-sentence">{activeTab.flow.steps[STEP_META[stepIdx].key].sentence}</p>
                <div className="lf-step-nav">
                  <button
                    ref={prevStepRef}
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => {
                      const next = Math.max(0, stepIdx - 1);
                      setStepIdx(next);
                      if (next === 0) nextStepRef.current?.focus();
                    }}
                  >
                    ← Prev
                  </button>
                  <button
                    ref={nextStepRef}
                    type="button"
                    disabled={stepIdx === STEP_META.length - 1}
                    onClick={() => {
                      const next = Math.min(STEP_META.length - 1, stepIdx + 1);
                      setStepIdx(next);
                      if (next === STEP_META.length - 1) prevStepRef.current?.focus();
                    }}
                  >
                    Next →
                  </button>
                </div>
              </div>
              <div className="lf-stage-body">
                <FlowStepBody flow={activeTab.flow} step={STEP_META[stepIdx].key} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
