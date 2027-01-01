import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type ComponentExample = { cmd: string; files: { path: string; added: string[] }[] };

type Flow = { steps: { command: { cmd: string }; diff: { patch: string } } };

const FLOWS_PATH = 'web-docs/flows.json';
const COMPONENT = 'infra:cloudnative-pg';

function addedLines(patch: string): ComponentExample['files'] {
  const files: ComponentExample['files'] = [];
  for (const line of patch.split('\n')) {
    if (line.startsWith('+++ b/')) files.push({ path: line.slice('+++ b/'.length), added: [] });
    else if (line.startsWith('---')) continue;
    else if (line.startsWith('-')) throw new Error(`${FLOWS_PATH}: adding ${COMPONENT} removes a line: ${line}`);
    else if (line.startsWith('+')) files.at(-1)!.added.push(line);
  }
  return files;
}

// The command that adds the Postgres operator to the reference project, and the lines it writes.
export function readComponentExample(root: string): ComponentExample {
  const path = join(root, FLOWS_PATH);
  if (!existsSync(path)) throw new Error(`${FLOWS_PATH}: missing from the latest release`);
  const { flows } = JSON.parse(readFileSync(path, 'utf8')) as { flows: Flow[] };
  const flow = flows.find(({ steps }) => steps.command.cmd.endsWith(` ${COMPONENT}`));
  if (!flow) throw new Error(`${FLOWS_PATH}: no flow adds ${COMPONENT}`);
  const files = addedLines(flow.steps.diff.patch);
  if (files.length === 0) throw new Error(`${FLOWS_PATH}: adding ${COMPONENT} changes no file`);
  return { cmd: flow.steps.command.cmd, files };
}
