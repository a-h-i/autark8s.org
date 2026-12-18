import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { parse, parseAllDocuments } from 'yaml';

export type Crop = { x: number; y: number; w: number; h: number; image_width: number; image_height: number };
export type LogoStyle = { backing?: 'light'; crop?: Crop };
export type Chip = { label: string; ids: string[]; logo?: string };
export type StackLayer = { id: string; title: string; tool: { label: string; logo?: string }; chips: Chip[] };
export type Stack =
  | { absent: true }
  | {
      absent: false;
      layers: StackLayer[];
      also: Chip[];
      alsoPrefix: string;
      slot: { layer: string; label: string };
      clusters: Record<string, string[]>;
      logos: Record<string, LogoStyle>;
    };

type CatalogueEntry = { label?: string; layer?: string; logo?: string; plumbing?: boolean; hidden?: boolean };
// A tool says `name` in a catalogue released before it said `label`.
type Part = { label?: string; name?: string; logo?: string };
type Catalogue = {
  layers: { id: string; title: string; tool: Part }[];
  fixed?: Record<string, Part[]>;
  logos?: Record<string, LogoStyle>;
  components: Record<string, CatalogueEntry>;
};

const CATALOGUE = 'web-docs/components.yaml';
const DIAGRAMS = 'scripts/diagrams/diagrams.yaml';
const KUBERNETES = 'examples/reference/kubernetes';
const KINDS = ['controllers', 'configs', 'apps'];
const PLATFORM_PATH = /(?:^|\/)autark8s\/(?:controllers|configs|apps)\/([^/]+)/;

function readYaml(path: string): unknown {
  return parse(readFileSync(path, 'utf8'));
}

function checkId(id: string, entry: string): string {
  if (id === '' || id === '.' || id === '..' || /[:?]/.test(id))
    throw new Error(`cannot derive a component id from ${entry}`);
  return id;
}

// The component id of a kustomization entry, or '' for a file.
export function idOf(entry: string): string {
  if (entry.endsWith('.yaml') || entry.endsWith('.yml')) return '';
  const path = entry.replace(/^\.\//, '');
  return checkId(PLATFORM_PATH.exec(path)?.[1] ?? path.split('/')[0], entry);
}

const list = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

function inFile<T>(file: string, read: () => T): T {
  try {
    return read();
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
}

// The folder of the kustomization that `autark8s cluster sync` writes; its resources count as the cluster's own.
const GENERATED = 'generated';

function readKustomization(dir: string, path: string): { resources: string[]; components: string[] } {
  const kustomization = (parse(readFileSync(join(dir, path, 'kustomization.yaml'), 'utf8')) ?? {}) as {
    resources?: unknown;
    components?: unknown;
  };
  return { resources: list(kustomization.resources), components: list(kustomization.components) };
}

function kustomizationIds(dir: string, kind: string): string[] {
  const file = `${basename(dir)}/${kind}/kustomization.yaml`;
  return inFile(file, () => {
    const { resources, components } = readKustomization(dir, kind);
    const entries = [...resources, ...components].flatMap((entry) =>
      entry === GENERATED ? readKustomization(dir, join(kind, GENERATED)).resources : [entry],
    );
    return entries.map(idOf).filter(Boolean);
  });
}

function fluxIds(dir: string, name: string): string[] {
  return inFile(`${name}.autark8s.yaml`, () =>
    parseAllDocuments(readFileSync(join(dir, `${name}.autark8s.yaml`), 'utf8')).flatMap((doc) => {
      if (doc.errors.length) throw doc.errors[0];
      const parsed = doc.toJS() as { kind?: string; spec?: { components?: unknown } } | null;
      if (parsed?.kind !== 'Kustomization') return [];
      return list(parsed.spec?.components).map((component) =>
        checkId(component.slice(component.lastIndexOf('/') + 1), component),
      );
    }),
  );
}

// The sorted ids a cluster directory deploys.
export function clusterIds(dir: string, name: string): string[] {
  const ids = new Set([...KINDS.flatMap((kind) => kustomizationIds(dir, kind)), ...fluxIds(dir, name)]);
  return [...ids].sort();
}

function deployedIds(root: string): Record<string, string[]> {
  const base = join(root, KUBERNETES);
  if (!existsSync(base)) return {};
  const out: Record<string, string[]> = {};
  for (const name of readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()) {
    if (
      readdirSync(join(base, name), { withFileTypes: true }).some(
        (f) => f.isFile() && f.name.endsWith('.autark8s.yaml'),
      )
    )
      out[name] = clusterIds(join(base, name), name);
  }
  return out;
}

function merge(chips: Chip[], label: string, id: string, logo?: string): void {
  const same = chips.find((chip) => chip.label === label);
  if (!same) chips.push({ label, ids: [id], ...(logo ? { logo } : {}) });
  else {
    same.ids.push(id);
    if (!same.logo && logo) same.logo = logo;
  }
}

type LayersConfig = {
  slot?: { layer?: string; label?: string };
  plumbing_prefix?: string;
  apps_slot?: string;
  also_prefix?: string;
};

// The slot and the prefix, from the keys of the current diagrams.yaml or of a release that called them apps_slot and also_prefix.
function layersConfig(root: string): { slot: { layer: string; label: string }; alsoPrefix: string } {
  const path = join(root, DIAGRAMS);
  const layers = existsSync(path) ? ((readYaml(path) as { layers?: LayersConfig } | null)?.layers ?? {}) : {};
  return {
    slot: { layer: layers.slot?.layer || 'apps', label: layers.slot?.label || layers.apps_slot || 'Your workloads' },
    alsoPrefix: layers.plumbing_prefix || layers.also_prefix || 'Also:',
  };
}

// What the strip shows, read from the tree's catalogue and the reference clusters' kustomizations; absent when the tree has no catalogue.
export function readStack(root: string): Stack {
  const path = join(root, CATALOGUE);
  if (!existsSync(path)) return { absent: true };
  const catalogue = readYaml(path) as Catalogue;
  const clusters = deployedIds(root);
  const used = new Set<string>();
  for (const [cluster, ids] of Object.entries(clusters)) {
    for (const id of ids) {
      if (!(id in catalogue.components))
        throw new Error(`component ${id} (cluster ${cluster}) has no entry in ${CATALOGUE}`);
      used.add(id);
    }
  }
  const shown: Record<string, Chip[]> = {};
  const also: Chip[] = [];
  for (const [id, entry] of Object.entries(catalogue.components)) {
    if (!used.has(id) || entry.hidden) continue;
    if (entry.plumbing) merge(also, entry.label!, id);
    else merge((shown[entry.layer!] ??= []), entry.label!, id, entry.logo);
  }
  const layers = catalogue.layers.map((layer): StackLayer => {
    const fixed = (catalogue.fixed?.[layer.id] ?? []).map((part): Chip => ({
      label: part.label!,
      ids: [],
      ...(part.logo ? { logo: part.logo } : {}),
    }));
    const tool = {
      label: (layer.tool.label ?? layer.tool.name)!,
      ...(layer.tool.logo ? { logo: layer.tool.logo } : {}),
    };
    return { id: layer.id, title: layer.title, tool, chips: [...(shown[layer.id] ?? []), ...fixed] };
  });
  const files = new Set(
    layers
      .flatMap((layer) => [layer.tool.logo, ...layer.chips.map((chip) => chip.logo)])
      .filter((f): f is string => !!f),
  );
  for (const file of files) {
    if (!existsSync(join(root, 'design/assets', file))) throw new Error(`logo ${file} is missing under design/assets/`);
  }
  const logos = Object.fromEntries([...files].sort().map((file) => [file, catalogue.logos?.[file] ?? {}]));
  return { absent: false, layers, also, clusters, logos, ...layersConfig(root) };
}

// Copies the logos a stack uses from the tree into `out`.
export function copyLogos(root: string, stack: Stack, out: string): void {
  rmSync(out, { recursive: true, force: true });
  if (stack.absent) return;
  for (const file of Object.keys(stack.logos)) {
    mkdirSync(dirname(join(out, file)), { recursive: true });
    copyFileSync(join(root, 'design/assets', file), join(out, file));
  }
}
