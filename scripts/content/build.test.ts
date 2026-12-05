import { beforeAll, beforeEach, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
import { makeRepo } from '../../tests/fixtures/make-repo';
import { buildContent } from './build';
import { listTags } from './git';

const site = 'https://autark8s.org';
const root = mkdtempSync(join(tmpdir(), 'content-test-'));
const repo = join(root, 'repo');
const brokenOld = join(root, 'broken-old');
const brokenLatest = join(root, 'broken-latest');
let out: string;
let generated: string;

beforeAll(() => {
  makeRepo(repo);
  makeRepo(brokenOld, { brokenLinkIn: 'v0.1.1' });
  makeRepo(brokenLatest, { brokenLinkIn: 'v0.2.0' });
});

beforeEach(() => {
  out = mkdtempSync(join(root, 'out-'));
  generated = mkdtempSync(join(root, 'gen-'));
});

const text = (path: string) => Bun.file(path).text();
const frontMatter = (md: string) => parse(md.split('---\n')[1]) as Record<string, any>;

test('lists tags', async () => {
  expect(await listTags(repo)).toContain('v0.3.0-rc.1');
});

test('writes one set per minor with banner and canonical', async () => {
  const r = await buildContent({ repo, out, generated, site });
  expect(r.versions.map((v) => v.tag)).toEqual(['v0.2.0', 'v0.1.1']);

  const old = frontMatter(await text(`${out}/v0.1/runbooks/old.md`));
  expect(old.banner.content).toContain("You're reading v0.1; the latest is");
  expect(old.banner.content).toContain('<a href="/docs/v0.2/quickstart/">v0.2</a>');
  expect(old.head[0].attrs.href).toBe(`${site}/docs/v0.1/runbooks/old/`);

  const same = frontMatter(await text(`${out}/v0.1/runbooks/new-app.md`));
  expect(same.banner.content).toContain('<a href="/docs/v0.2/runbooks/new-app/">v0.2</a>');
  expect(same.head[0].attrs.href).toBe(`${site}/docs/v0.2/runbooks/new-app/`);

  const oldIndex = frontMatter(await text(`${out}/v0.1/releases/index.md`));
  expect(oldIndex.banner.content).toContain('<a href="/docs/v0.2/releases/">v0.2</a>');
  expect(oldIndex.head[0].attrs.href).toBe(`${site}/docs/v0.2/releases/`);
  expect(frontMatter(await text(`${out}/v0.2/releases/index.md`)).banner).toBeUndefined();

  const latest = frontMatter(await text(`${out}/v0.2/runbooks/new-app.md`));
  expect(latest.banner).toBeUndefined();
  expect(latest.head[0].attrs.href).toBe(`${site}/docs/v0.2/runbooks/new-app/`);
});

test('renders sections, README as index, and rewrites links', async () => {
  await buildContent({ repo, out, generated, site });
  const page = await text(`${out}/v0.2/runbooks/new-app.md`);
  expect(page).toContain('(/docs/v0.2/procedures/)');
  expect(page).toContain('(/docs/v0.2/architecture/layout/#names)');
  expect(await text(`${out}/v0.2/runbooks/index.md`)).toContain('(/docs/v0.2/runbooks/new-app/)');
  expect(await text(`${out}/v0.2/quickstart.md`)).toContain('(/docs/v0.2/runbooks/)');
  expect(await text(`${out}/v0.2/architecture/layout.md`)).toContain('https://github.com/a-h-i/autark8s/blob/v0.2.0/topology/README.md');
  expect(await Bun.file(`${out}/v0.2/architecture/assets/index.md`).exists()).toBe(false);
});

test('a minor renders only its own release notes, with a generated index', async () => {
  const r = await buildContent({ repo, out, generated, site });
  const index = await text(`${out}/v0.2/releases/index.md`);
  expect(frontMatter(index).title).toBe('Releases');
  expect(index.indexOf('v0.2.1')).toBeLessThan(index.indexOf('v0.2.0'));
  expect(index).toContain('(/docs/v0.2/releases/v0.2.0/)');
  expect(frontMatter(await text(`${out}/v0.2/releases/v0.2.1.md`)).sidebar.order).toBe(1);
  expect(frontMatter(await text(`${out}/v0.2/releases/upgrading-from-v0.1.md`)).sidebar.order).toBe(3);
  expect(await text(`${out}/v0.1/releases/index.md`)).toContain('No releases are published for v0.1 yet.');
  expect(await Bun.file(`${out}/v0.1/releases/v0.2.0.md`).exists()).toBe(false);

  const versions = JSON.parse(await text(`${generated}/versions.json`));
  expect(versions.versions).toEqual(r.versions);
  expect(versions.routes['v0.2']).toContain('releases/v0.2.0');
  expect(versions.routes['v0.1']).not.toContain('releases/v0.2.0');
  const redirects = JSON.parse(await text(`${generated}/redirects.json`));
  expect(redirects['/docs/']).toBe('/docs/v0.2/quickstart/');
  expect(redirects['/docs/runbooks/new-app/']).toBe('/docs/v0.2/runbooks/new-app/');
});

test('an unresolved link warns on an older minor', async () => {
  const r = await buildContent({ repo: brokenOld, out, generated, site });
  expect(r.warnings).toContain('v0.1 runbooks/new-app: ../procedures/gone.md');
});

test('an unresolved link fails on the latest minor', async () => {
  await expect(buildContent({ repo: brokenLatest, out, generated, site })).rejects.toThrow('v0.2 runbooks/new-app: ../procedures/gone.md');
});

test('a page without a heading fails naming the minor and path', async () => {
  const repoNoTitle = join(root, 'no-title');
  makeRepo(repoNoTitle);
  Bun.spawnSync(['sh', '-c', `printf 'no heading\\n' > docs/procedures/README.md && git add -A && git -c user.name=t -c user.email=t@t commit -qm x && git tag -f v0.2.0`], { cwd: repoNoTitle });
  await expect(buildContent({ repo: repoNoTitle, out, generated, site })).rejects.toThrow('v0.2 docs/procedures/README.md');
});

test('a latest minor without a quickstart page fails naming the minor', async () => {
  const repoNoQuickstart = join(root, 'no-quickstart');
  makeRepo(repoNoQuickstart);
  Bun.spawnSync(['sh', '-c', `git rm -q docs/getting-started.md && git -c user.name=t -c user.email=t@t commit -qm x && git tag -f v0.2.0`], { cwd: repoNoQuickstart });
  await expect(buildContent({ repo: repoNoQuickstart, out, generated, site })).rejects.toThrow('v0.2: the latest minor has no quickstart page');
});

test('the releases index sorts before its notes', async () => {
  await buildContent({ repo, out, generated, site });
  expect(frontMatter(await text(`${out}/v0.2/releases/index.md`)).sidebar.order).toBe(0);
});

test('AUTARK8S_REFS=main builds a dev set', async () => {
  const r = await buildContent({ repo, refs: ['main'], out, generated, site });
  expect(r.versions).toEqual([{ minor: 'dev', tag: 'main', latest: true }]);
  expect(await text(`${out}/dev/releases/index.md`)).toContain('No releases are published for dev yet.');
});

test('main beside tags is a dev set that is not latest', async () => {
  const r = await buildContent({ repo, refs: ['v0.2.0', 'main'], out, generated, site });
  expect(r.versions).toEqual([
    { minor: 'v0.2', tag: 'v0.2.0', latest: true },
    { minor: 'dev', tag: 'main', latest: false },
  ]);
  expect(frontMatter(await text(`${out}/dev/quickstart.md`)).banner.content).toContain("You're reading dev; the latest is");
});

test('a ref that is neither a release tag nor main throws', async () => {
  await expect(buildContent({ repo, refs: ['v0.2.0', 'feature-x'], out, generated, site })).rejects.toThrow('feature-x');
});

test('writes the latest tag topology and checks the annotated paths', async () => {
  await buildContent({ repo, out, generated, site, annotated: () => ['topology/', 'docs/'] });
  const topology = JSON.parse(await text(`${generated}/topology.json`));
  expect(topology.hosts.map((h: { name: string }) => h.name)).toEqual(['host-1', 'host-2', 'host-3']);
});

test('fails when an annotated path is missing from the latest tag', async () => {
  await expect(buildContent({ repo, out, generated, site, annotated: () => ['topology/', 'gone/'] })).rejects.toThrow('gone/');
});
