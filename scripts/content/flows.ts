import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { codeToHtml } from 'shiki';

export type ChangedFile = { path: string; status: 'A' | 'M' };
export type FlowComponent = { id: string; label: string; layer: string };
export type FlowResource = { kind: string; name: string; namespace: string };

export type RawFlow = {
  id: string;
  label: string;
  badge?: string;
  summary: string;
  cluster: string;
  steps: {
    command: { sentence: string; cmd: string; stdout: string };
    diff: { sentence: string; files: ChangedFile[]; patch: string };
    push: { sentence: string; cmd: string };
    cluster: { sentence: string; components: FlowComponent[]; resources: FlowResource[] };
  };
};

export type HighlightedFlow = {
  id: string;
  label: string;
  badge: string;
  summary: string;
  cluster: string;
  steps: {
    command: { sentence: string; cmdHtml: string; stdoutHtml: string };
    diff: { sentence: string; files: ChangedFile[]; patchHtml: string };
    push: { sentence: string; cmdHtml: string };
    cluster: { sentence: string; components: FlowComponent[]; resources: FlowResource[] };
  };
};

export type Flows = { absent: true } | { absent: false; flows: HighlightedFlow[] };

const FLOWS_PATH = 'web-docs/flows.json';

const highlight = (text: string, lang: 'sh' | 'diff' | 'text') =>
  codeToHtml(text, { lang, themes: { dark: 'github-dark', light: 'github-light' }, defaultColor: false });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(obj: Record<string, unknown>, key: string, ctx: string): string {
  const val = obj[key];
  if (typeof val !== 'string' || !val) throw new Error(`${ctx}.${key} must be a non-empty string`);
  return val;
}

function optionalString(value: unknown, ctx: string): string {
  if (value === undefined) return '';
  if (typeof value !== 'string') throw new Error(`${ctx} must be a string`);
  return value;
}

function parseRawFlow(value: unknown, index: number): RawFlow {
  const ctx = `flows[${index}]`;
  if (!isRecord(value)) throw new Error(`${ctx} must be an object`);
  const id = requireString(value, 'id', ctx);
  const label = requireString(value, 'label', ctx);
  const badge = optionalString(value.badge, `${ctx}.badge`);
  const summary = requireString(value, 'summary', ctx);
  const cluster = requireString(value, 'cluster', ctx);

  if (!isRecord(value.steps)) throw new Error(`${ctx}.steps must be an object`);
  const { command, diff, push, cluster: clusterStep } = value.steps;
  if (!isRecord(command) || !isRecord(diff) || !isRecord(push) || !isRecord(clusterStep)) {
    throw new Error(`${ctx}.steps must include command, diff, push, and cluster objects`);
  }
  if (!Array.isArray(diff.files)) throw new Error(`${ctx}.steps.diff.files must be an array`);
  if (!Array.isArray(clusterStep.components)) throw new Error(`${ctx}.steps.cluster.components must be an array`);
  if (!Array.isArray(clusterStep.resources)) throw new Error(`${ctx}.steps.cluster.resources must be an array`);

  return {
    id,
    label,
    badge,
    summary,
    cluster,
    steps: {
      command: {
        sentence: requireString(command, 'sentence', `${ctx}.steps.command`),
        cmd: requireString(command, 'cmd', `${ctx}.steps.command`),
        stdout: optionalString(command.stdout, `${ctx}.steps.command.stdout`),
      },
      diff: {
        sentence: requireString(diff, 'sentence', `${ctx}.steps.diff`),
        files: diff.files.map((f, i) => {
          if (!isRecord(f)) throw new Error(`${ctx}.steps.diff.files[${i}] must be an object`);
          const status = requireString(f, 'status', `${ctx}.steps.diff.files[${i}]`);
          if (status !== 'A' && status !== 'M') {
            throw new Error(`${ctx}.steps.diff.files[${i}].status must be A or M`);
          }
          return {
            path: requireString(f, 'path', `${ctx}.steps.diff.files[${i}]`),
            status,
          };
        }),
        patch: requireString(diff, 'patch', `${ctx}.steps.diff`),
      },
      push: {
        sentence: requireString(push, 'sentence', `${ctx}.steps.push`),
        cmd: requireString(push, 'cmd', `${ctx}.steps.push`),
      },
      cluster: {
        sentence: requireString(clusterStep, 'sentence', `${ctx}.steps.cluster`),
        components: clusterStep.components.map((c, i) => {
          if (!isRecord(c)) throw new Error(`${ctx}.steps.cluster.components[${i}] must be an object`);
          return {
            id: requireString(c, 'id', `${ctx}.steps.cluster.components[${i}]`),
            label: requireString(c, 'label', `${ctx}.steps.cluster.components[${i}]`),
            layer: requireString(c, 'layer', `${ctx}.steps.cluster.components[${i}]`),
          };
        }),
        resources: clusterStep.resources.map((r, i) => {
          if (!isRecord(r)) throw new Error(`${ctx}.steps.cluster.resources[${i}] must be an object`);
          return {
            kind: requireString(r, 'kind', `${ctx}.steps.cluster.resources[${i}]`),
            name: requireString(r, 'name', `${ctx}.steps.cluster.resources[${i}]`),
            namespace: optionalString(r.namespace, `${ctx}.steps.cluster.resources[${i}].namespace`),
          };
        }),
      },
    },
  };
}

// Reads and Shiki-highlights web-docs/flows.json from the ref root; absent on older tags without the file.
export async function readFlows(root: string): Promise<Flows> {
  const path = join(root, FLOWS_PATH);
  if (!existsSync(path)) return { absent: true };
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${FLOWS_PATH}: invalid JSON: ${(error as Error).message}`, { cause: error });
  }
  if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.flows)) {
    throw new Error(`${FLOWS_PATH}: expected { version: 1, flows: [...] }`);
  }
  const rawFlows = parsed.flows.map(parseRawFlow);
  const seenIds = new Set<string>();
  for (const flow of rawFlows) {
    if (flow.id === 'lose-a-host' || seenIds.has(flow.id)) {
      throw new Error(`${FLOWS_PATH}: duplicate or reserved flow id: ${flow.id}`);
    }
    seenIds.add(flow.id);
  }
  const flows: HighlightedFlow[] = await Promise.all(
    rawFlows.map(async (f) => ({
      id: f.id,
      label: f.label,
      badge: f.badge,
      summary: f.summary,
      cluster: f.cluster,
      steps: {
        command: {
          cmdHtml: await highlight(`$ ${f.steps.command.cmd}`, 'sh'),
          sentence: f.steps.command.sentence,
          stdoutHtml: f.steps.command.stdout ? await highlight(f.steps.command.stdout, 'text') : '',
        },
        diff: {
          sentence: f.steps.diff.sentence,
          files: f.steps.diff.files,
          patchHtml: await highlight(f.steps.diff.patch, 'diff'),
        },
        push: {
          sentence: f.steps.push.sentence,
          cmdHtml: await highlight(`$ ${f.steps.push.cmd}`, 'sh'),
        },
        cluster: f.steps.cluster,
      },
    })),
  );
  return { absent: false, flows };
}
