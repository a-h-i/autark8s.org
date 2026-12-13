import { Fragment } from 'react';
import type { DeclaredFile } from '../../../scripts/content/topology';
import type { Chip, LogoStyle, Stack } from '../../../scripts/content/stack';
import './diagrams.css';

const INGRESS = new Set(['cilium', 'envoy-gateway', 'external-dns', 'lb-ipam']);
const SIZE = 20;

function LogoImg({ file, style }: { file: string; style: LogoStyle }) {
  const url = `/stack-logos/${file}`;
  const c = style.crop;
  const image = c
    ? {
        backgroundImage: `url(${url})`,
        backgroundSize: `${(c.image_width / c.w) * SIZE}px ${(c.image_height / c.h) * SIZE}px`,
        backgroundPosition: `${-(c.x / c.w) * SIZE}px ${-(c.y / c.h) * SIZE}px`,
      }
    : { backgroundImage: `url(${url})` };
  return (
    <span className="stack-logo" data-backing={style.backing} aria-hidden="true">
      <span className="stack-logo-img" style={image} />
    </span>
  );
}

// The ids a selection lights, or null when everything is lit.
function litIds(stack: Extract<Stack, { absent: false }>, selected: DeclaredFile | null): Set<string> | null {
  if (!selected) return null;
  const ids = new Set(selected.clusters.flatMap((cluster) => stack.clusters[cluster] ?? []));
  if (selected.kind !== 'vswitch') return ids;
  return new Set([...ids].filter((id) => INGRESS.has(id)));
}

export default function StackStrip({ stack, selected }: { stack: Stack; selected: DeclaredFile | null }) {
  if (stack.absent) return null;
  const ids = litIds(stack, selected);
  const isLit = (chip: Chip) =>
    !ids || (chip.ids.length ? chip.ids.some((id) => ids.has(id)) : selected?.kind !== 'vswitch');
  return (
    <div className="stack">
      <p className="topo-title">What it runs</p>
      <div className="stack-rows">
        {stack.layers.map((layer) => {
          const hits = layer.chips.map(isLit);
          return (
            <div key={layer.id} className="stack-row" data-dim={!hits.some(Boolean) || undefined}>
              <span className="stack-layer">{layer.title}</span>
              <ul className="stack-chips">
                {layer.id === stack.slot.layer && <li className="stack-chip is-slot">{stack.slot.label}</li>}
                {layer.chips.map((chip, i) => (
                  <li key={chip.label} className="stack-chip" data-dim={!hits[i] || undefined}>
                    {chip.logo && <LogoImg file={chip.logo} style={stack.logos[chip.logo] ?? {}} />}
                    {chip.label}
                  </li>
                ))}
              </ul>
              <span className="stack-tool">
                <span className="stack-by">applied by</span>
                {layer.tool.logo && <LogoImg file={layer.tool.logo} style={stack.logos[layer.tool.logo] ?? {}} />}
                {layer.tool.label}
              </span>
            </div>
          );
        })}
      </div>
      {stack.also.length > 0 && (
        <p className="stack-also">
          {stack.alsoPrefix}{' '}
          {stack.also.map((chip, i) => (
            <Fragment key={chip.label}>
              {i > 0 && ' '}
              <span className="stack-also-item">
                {chip.label}
                {i < stack.also.length - 1 ? ',' : ''}
              </span>
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}
