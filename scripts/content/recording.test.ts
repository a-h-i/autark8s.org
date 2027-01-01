import { beforeEach, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Recording, readRecording, writeRecording } from './recording';

const FIXTURE = join(import.meta.dir, '../../tests/fixtures/recording');
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'recording-'));
  cpSync(FIXTURE, dir, { recursive: true });
});

const rewrite = (name: string, change: (text: string) => string) =>
  writeFileSync(join(dir, name), change(readFileSync(join(dir, name), 'utf8')));
const withFacts = (facts: object) =>
  rewrite('upgrade.json', (text) => JSON.stringify({ ...(JSON.parse(text) as object), ...facts }));

test('the page gets the facts, the length and the still in the site colours', async () => {
  const recording = await readRecording(dir);
  expect(recording).toMatchObject({ cluster: 'stand-in', version: 'v1.37.4', minutes: 99, seconds: 30 });
  expect(recording.stillHtml).toContain('<span style="color:var(--term-color-2)">Ready</span>');
});

test('without a recording the page gets none, and an earlier one is removed', async () => {
  const generated = mkdtempSync(join(tmpdir(), 'generated-'));
  const publicDir = join(generated, 'public');
  const written = () => JSON.parse(readFileSync(join(generated, 'recording.json'), 'utf8')) as Recording | null;

  await writeRecording(dir, generated, publicDir);
  expect(written()!.cluster).toBe('stand-in');
  expect(existsSync(join(publicDir, 'upgrade.cast'))).toBe(true);

  await writeRecording(join(dir, 'gone'), generated, publicDir);
  expect(written()).toBeNull();
  expect(existsSync(publicDir)).toBe(false);
});

test('a recording without one of its files is refused', async () => {
  rmSync(join(dir, 'still.ansi'));
  await expect(readRecording(dir)).rejects.toThrow('still.ansi');
});

test('a still that shows nothing is refused', async () => {
  rewrite('still.ansi', () => '\u001b[32m \u001b[0m\n\n');
  await expect(readRecording(dir)).rejects.toThrow('still.ansi shows no text');
});

test('facts that are missing or not measured are refused', async () => {
  withFacts({ minutes: 'N' });
  await expect(readRecording(dir)).rejects.toThrow('minutes must be 1 or more');
});

test('a run in which the app missed a request is refused', async () => {
  withFacts({ failedRequests: 1 });
  await expect(readRecording(dir)).rejects.toThrow('failedRequests must be 0');
});

test('a cast that a phone could not show is refused', async () => {
  rewrite('upgrade.cast', (text) => text.replace('"width":64', '"width":80'));
  await expect(readRecording(dir)).rejects.toThrow('must be 64 columns wide');
});

test('a cast whose length the page would get wrong is refused', async () => {
  rewrite('upgrade.cast', (text) => text.replace('"width":64', '"width":64,"idle_time_limit":2'));
  await expect(readRecording(dir)).rejects.toThrow('must not set idle_time_limit');
});
