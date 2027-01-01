import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { codeToHtml, normalizeTheme } from 'shiki';

export type RunFacts = {
  cluster: string;
  controlPlanes: number;
  workers: number;
  version: string;
  minutes: number;
  requests: number;
  failedRequests: number;
};
export type Recording = RunFacts & { seconds: number; stillHtml: string };

const COLUMNS = 64;
const CAST = 'upgrade.cast';

const ANSI_COLORS = ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'];
// The player's own colour variables, so that the still and the recording look the same.
const theme = normalizeTheme({
  name: 'terminal',
  type: 'dark',
  fg: 'var(--term-color-foreground)',
  bg: 'var(--term-color-background)',
  colors: Object.fromEntries(
    ANSI_COLORS.flatMap((color, i) => [
      [`terminal.ansi${color}`, `var(--term-color-${i})`],
      [`terminal.ansiBright${color}`, `var(--term-color-${i + 8})`],
    ]),
  ),
  settings: [],
});

function checkFacts(facts: RunFacts): void {
  const counts = ['controlPlanes', 'workers', 'minutes', 'requests'] as const;
  for (const key of counts) {
    if (!Number.isInteger(facts[key]) || facts[key] < 1) throw new Error(`recording: ${key} must be 1 or more`);
  }
  if (!/^v\d+\.\d+\.\d+$/.test(facts.version)) throw new Error('recording: version must be vX.Y.Z');
  if (!facts.cluster) throw new Error('recording: cluster is missing');
  if (facts.failedRequests !== 0)
    throw new Error('recording: failedRequests must be 0, since the page says that the app keeps answering');
}

function secondsOf(cast: string): number {
  const [header, ...events] = cast.trimEnd().split('\n');
  const { version, width, idle_time_limit } = JSON.parse(header) as Record<string, unknown>;
  if (version !== 2) throw new Error(`recording: ${CAST} must be asciicast v2`);
  if (width !== COLUMNS) throw new Error(`recording: ${CAST} must be ${COLUMNS} columns wide`);
  if (idle_time_limit !== undefined) throw new Error(`recording: ${CAST} must not set idle_time_limit`);
  if (events.length === 0) throw new Error(`recording: ${CAST} has no events`);
  const [seconds] = JSON.parse(events.at(-1)!) as [number];
  return Math.round(seconds);
}

export async function readRecording(dir: string): Promise<Recording> {
  const read = (name: string) => readFileSync(join(dir, name), 'utf8');
  const facts = JSON.parse(read('upgrade.json')) as RunFacts;
  checkFacts(facts);
  const still = read('still.ansi').trimEnd();
  if (!stripVTControlCharacters(still).trim()) throw new Error('recording: still.ansi shows no text');
  const stillHtml = await codeToHtml(still, {
    lang: 'ansi',
    theme,
    tabindex: false,
  });
  return { ...facts, seconds: secondsOf(read(CAST)), stillHtml };
}

// Writes the recording for the pages, or null and no file when there is none.
export async function writeRecording(dir: string, generated: string, publicDir: string): Promise<void> {
  rmSync(publicDir, { recursive: true, force: true });
  const recording = existsSync(dir) ? await readRecording(dir) : null;
  writeFileSync(join(generated, 'recording.json'), `${JSON.stringify(recording, null, 2)}\n`);
  if (!recording) return;
  mkdirSync(publicDir, { recursive: true });
  writeFileSync(join(publicDir, CAST), readFileSync(join(dir, CAST)));
}
