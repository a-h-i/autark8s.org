import { beforeAll, beforeEach, expect, test } from 'bun:test';
import { mkdtempSync } from 'node:fs';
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
interface FrontMatter {
  title: string;
  banner: { content: string };
  head: { attrs: { href: string } }[];
  sidebar: { order: number };
}
const frontMatter = (md: string) => parse(md.split('---\n')[1]) as FrontMatter;

interface SidebarEntry {
  label: string;
  link?: string;
  items?: SidebarEntry[];
}
interface VersionsJson {
  versions: unknown[];
  routes: Record<string, string[]>;
  index: Record<string, string>;
  sidebar: Record<string, SidebarEntry[]>;
}
const readJson = async <T>(path: string) => JSON.parse(await text(path)) as T;

test('lists tags', async () => {
  expect(await listTags(repo)).toContain('v0.3.0-rc.1');
});

test('writes one set per minor with banner and canonical', async () => {
  const r = await buildContent({ repo, out, generated, site });
  expect(r.versions.map((v) => v.tag)).toEqual(['v0.2.0', 'v0.1.1']);

  const old = frontMatter(await text(`${out}/v0.1/runbooks/old.md`));
  expect(old.banner.content).toContain("You're reading v0.1; the latest is");
  expect(old.banner.content).toContain('<a href="/docs/latest/quickstart/">v0.2</a>');
  expect(old.head[0].attrs.href).toBe(`${site}/docs/v0.1/runbooks/old/`);

  const same = frontMatter(await text(`${out}/v0.1/runbooks/new-app.md`));
  expect(same.banner.content).toContain('<a href="/docs/latest/runbooks/new-app/">v0.2</a>');
  expect(same.head[0].attrs.href).toBe(`${site}/docs/latest/runbooks/new-app/`);

  const oldIndex = frontMatter(await text(`${out}/v0.1/releases/index.md`));
  expect(oldIndex.banner.content).toContain('<a href="/docs/latest/releases/">v0.2</a>');
  expect(oldIndex.head[0].attrs.href).toBe(`${site}/docs/latest/releases/`);
  expect(frontMatter(await text(`${out}/latest/releases/index.md`)).banner).toBeUndefined();

  const latest = frontMatter(await text(`${out}/latest/runbooks/new-app.md`));
  expect(latest.banner).toBeUndefined();
  expect(latest.head[0].attrs.href).toBe(`${site}/docs/latest/runbooks/new-app/`);
});

test('renders sections, README as index, and rewrites links', async () => {
  await buildContent({ repo, out, generated, site });
  const page = await text(`${out}/latest/runbooks/new-app.md`);
  expect(page).toContain('(/docs/latest/procedures/)');
  expect(page).toContain('(/docs/latest/architecture/layout/#names)');
  expect(await text(`${out}/latest/runbooks.md`)).toContain('(/docs/latest/runbooks/new-app/)');
  expect(await text(`${out}/latest/quickstart.md`)).toContain('(/docs/latest/runbooks/)');
  expect(await text(`${out}/latest/architecture/layout.md`)).toContain(
    'https://github.com/a-h-i/autark8s/blob/v0.2.0/topology/README.md',
  );
  expect(await Bun.file(`${out}/latest/architecture/assets/index.md`).exists()).toBe(false);
});

test('a minor renders only its own release notes, with a generated index', async () => {
  const r = await buildContent({ repo, out, generated, site });
  const index = await text(`${out}/latest/releases/index.md`);
  expect(frontMatter(index).title).toBe('Releases');
  expect(index.indexOf('v0.2.1')).toBeLessThan(index.indexOf('v0.2.0'));
  expect(index).toContain('(/docs/latest/releases/v0.2.0/)');
  expect(frontMatter(await text(`${out}/latest/releases/v0.2.1.md`)).sidebar.order).toBe(1);
  expect(frontMatter(await text(`${out}/latest/releases/upgrading-from-v0.1.md`)).sidebar.order).toBe(3);
  expect(await text(`${out}/v0.1/releases/index.md`)).toContain('No releases are published for v0.1 yet.');
  expect(await Bun.file(`${out}/v0.1/releases/v0.2.0.md`).exists()).toBe(false);

  const versions = await readJson<VersionsJson>(`${generated}/versions.json`);
  expect(versions.versions).toEqual(r.versions.map((version, i) => ({ ...version, slot: ['latest', 'v0.1'][i] })));
  expect(versions.routes.latest).toContain('releases/v0.2.0');
  expect(versions.routes['v0.1']).not.toContain('releases/v0.2.0');
  const redirects = await readJson<Record<string, string>>(`${generated}/redirects.json`);
  expect(redirects['/docs/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/runbooks/new-app/']).toBe('/docs/latest/runbooks/new-app/');
});

test('an unresolved link warns on an older minor', async () => {
  const r = await buildContent({ repo: brokenOld, out, generated, site });
  expect(r.warnings).toContain('v0.1 runbooks/new-app: ../procedures/gone.md');
});

test('an unresolved link fails on the latest minor', async () => {
  await expect(buildContent({ repo: brokenLatest, out, generated, site })).rejects.toThrow(
    'v0.2 runbooks/new-app: ../procedures/gone.md',
  );
});

test('a page without a heading fails naming the minor and path', async () => {
  const repoNoTitle = join(root, 'no-title');
  makeRepo(repoNoTitle);
  Bun.spawnSync(
    [
      'sh',
      '-c',
      `printf 'no heading\\n' > docs/procedures/README.md && git add -A && git -c user.name=t -c user.email=t@t commit -qm x && git tag -f v0.2.0`,
    ],
    { cwd: repoNoTitle },
  );
  await expect(buildContent({ repo: repoNoTitle, out, generated, site })).rejects.toThrow(
    'v0.2 docs/procedures/README.md',
  );
});

const withBrokenTabs = (name: string, tag: string) => {
  const dir = join(root, name);
  makeRepo(dir);
  Bun.spawnSync(
    [
      'sh',
      '-c',
      `printf '# Procedures\\n\\n<!-- tabs -->\\n**A**\\n\\nbody\\n' > docs/procedures/README.md && git add -A && git -c user.name=t -c user.email=t@t commit -qm x && git tag -f ${tag}`,
    ],
    { cwd: dir },
  );
  return dir;
};

test('a malformed tab group fails on the latest minor naming the file and line', async () => {
  await expect(buildContent({ repo: withBrokenTabs('tabs-latest', 'v0.2.0'), out, generated, site })).rejects.toThrow(
    'v0.2 docs/procedures/README.md:3: <!-- tabs --> has no closing <!-- /tabs -->',
  );
});

test('a malformed tab group warns on an older minor and the page keeps its text', async () => {
  const r = await buildContent({ repo: withBrokenTabs('tabs-old', 'v0.1.1'), out, generated, site });
  expect(r.warnings).toContain('v0.1 docs/procedures/README.md:3: <!-- tabs --> has no closing <!-- /tabs -->');
  expect(await text(`${out}/v0.1/procedures.md`)).toContain('<!-- tabs -->');
});

test('a tab group is rendered into the page', async () => {
  await buildContent({ repo, out, generated, site });
  expect(await text(`${out}/latest/architecture/more/why.md`)).toContain('data-tabs');
});

test('a latest minor whose nav index is not a listed page fails naming the minor', async () => {
  const repoNoQuickstart = join(root, 'no-quickstart');
  makeRepo(repoNoQuickstart);
  Bun.spawnSync(
    [
      'sh',
      '-c',
      `git rm -q docs/getting-started.md && git -c user.name=t -c user.email=t@t commit -qm x && git tag -f v0.2.0`,
    ],
    { cwd: repoNoQuickstart },
  );
  await expect(buildContent({ repo: repoNoQuickstart, out, generated, site })).rejects.toThrow(
    'v0.2 nav: index docs/getting-started.md is not a listed page',
  );
});

test('v0.1 keeps its default routes and v0.2 follows its nav', async () => {
  const r = await buildContent({ repo, out, generated, site });
  const versions = await readJson<VersionsJson>(`${generated}/versions.json`);
  expect(versions.routes['v0.1']).toEqual(
    [
      'quickstart',
      'runbooks',
      'runbooks/new-app',
      'runbooks/old',
      'procedures',
      'architecture/layout',
      'releases',
    ].sort(),
  );
  expect(versions.routes.latest).toContain('architecture/more/why');
  expect(versions.routes.latest).not.toContain('architecture/assets');
  expect(versions.index).toEqual({ latest: 'quickstart', 'v0.1': 'quickstart' });
  const labels = (items: SidebarEntry[]): string[] =>
    items.flatMap((i) => (i.items ? [i.label, ...labels(i.items)] : [i.label]));
  expect(labels(versions.sidebar.latest)).toEqual([
    'Quickstart',
    'Runbooks',
    'Runbooks',
    'Add an app',
    'Procedures',
    'Procedures',
    'Architecture',
    'Layout',
    'More',
    'Why this exists',
  ]);
  expect(versions.sidebar.latest[3].items[0]).toEqual({ label: 'Layout', link: '/docs/latest/architecture/layout/' });
  expect(r.warnings).toEqual([]);
});

test('web-only pages render and a was: route redirects', async () => {
  await buildContent({ repo, out, generated, site });
  expect(await text(`${out}/latest/architecture/more/why.md`)).toContain('(/docs/latest/architecture/layout/)');
  const redirects = await readJson<Record<string, string>>(`${generated}/redirects.json`);
  expect(redirects['/docs/v0.2/runbooks/old-name/']).toBe('/docs/latest/runbooks/new-app/');
  expect(redirects['/docs/runbooks/old-name/']).toBe('/docs/latest/runbooks/new-app/');
});

test('a nav error warns on an older minor', async () => {
  const bad = join(root, 'bad-old-nav');
  makeRepo(bad);
  Bun.spawnSync(
    [
      'sh',
      '-c',
      `git checkout -q v0.1.1 && printf 'sections: nope\\n' > web-docs-tmp && mkdir web-docs && mv web-docs-tmp web-docs/nav.yaml && git add -A && git -c user.name=t -c user.email=t@t commit -qm x && git tag -f v0.1.1 && git checkout -q main`,
    ],
    { cwd: bad },
  );
  const r = await buildContent({ repo: bad, out, generated, site });
  expect(r.warnings.some((w) => w.startsWith('v0.1 nav: '))).toBe(true);
});

test('an older minor whose nav lists no pages warns and uses the default layout', async () => {
  const bare = join(root, 'empty-old-nav');
  makeRepo(bare);
  Bun.spawnSync(
    [
      'sh',
      '-c',
      `git checkout -q v0.1.1 && mkdir web-docs && printf 'index: docs/getting-started.md\\nsections: []\\n' > web-docs/nav.yaml && git add -A && git -c user.name=t -c user.email=t@t commit -qm x && git tag -f v0.1.1 && git checkout -q main`,
    ],
    { cwd: bare },
  );
  const r = await buildContent({ repo: bare, out, generated, site });
  expect(r.warnings).toContain('v0.1 nav: lists no pages, using the default layout');
  expect((await readJson<VersionsJson>(`${generated}/versions.json`)).routes['v0.1']).toContain('runbooks/new-app');
});

test('the releases index sorts before its notes', async () => {
  await buildContent({ repo, out, generated, site });
  expect(frontMatter(await text(`${out}/latest/releases/index.md`)).sidebar.order).toBe(0);
});

test('AUTARK8S_REFS=main builds a dev set', async () => {
  const r = await buildContent({ repo, refs: ['main'], out, generated, site });
  expect(r.versions).toEqual([{ minor: 'dev', tag: 'main', latest: true }]);
  expect(await text(`${out}/latest/releases/index.md`)).toContain('No releases are published for dev yet.');
  expect(await text(`${out}/latest/procedures.md`)).toContain('Nothing yet in dev.');
});

test('main beside tags is a dev set that is not latest', async () => {
  const r = await buildContent({ repo, refs: ['v0.2.0', 'main'], out, generated, site });
  expect(r.versions).toEqual([
    { minor: 'v0.2', tag: 'v0.2.0', latest: true },
    { minor: 'dev', tag: 'main', latest: false },
  ]);
  expect(frontMatter(await text(`${out}/dev/quickstart.md`)).banner.content).toContain(
    "You're reading dev; the latest is",
  );
});

test('a page reads the release tag of its set in place of the marker, and on main the latest release', async () => {
  await buildContent({ repo, refs: ['v0.2.0', 'main'], out, generated, site });
  expect(await text(`${out}/latest/procedures.md`)).toContain('Nothing yet in v0.2.0.');
  expect(await text(`${out}/dev/procedures.md`)).toContain('Nothing yet in v0.2.0.');
});

test('a ref that is neither a release tag nor main throws', async () => {
  await expect(buildContent({ repo, refs: ['v0.2.0', 'feature-x'], out, generated, site })).rejects.toThrow(
    'feature-x',
  );
});

test('writes the latest tag topology and checks the annotated paths', async () => {
  await buildContent({ repo, out, generated, site, annotated: () => ['topology/', 'topology/hosts/'] });
  const topology = await readJson<{ hosts: { name: string }[] }>(`${generated}/topology.json`);
  expect(topology.hosts.map((h) => h.name)).toEqual(['host-1', 'host-2', 'host-3', 'host-4']);
});

test('fails when an annotated path is missing from the latest tag', async () => {
  await expect(buildContent({ repo, out, generated, site, annotated: () => ['topology/', 'gone/'] })).rejects.toThrow(
    'gone/',
  );
});

test('a path that exists only at the repo root is not in the project', async () => {
  await expect(buildContent({ repo, out, generated, site, annotated: () => ['topology/', 'docs/'] })).rejects.toThrow(
    'docs/',
  );
});

test('writes the latest tag stack and copies its logos', async () => {
  const logos = join(root, `logos-${Date.now()}`);
  await buildContent({ repo, out, generated, logos, site });
  const stack = await readJson<{ absent: boolean; clusters: Record<string, string[]> }>(`${generated}/stack.json`);
  expect(stack.absent).toBe(false);
  expect(stack.clusters.ci).toContain('arc-runners');
  expect(await Bun.file(join(logos, 'cilium/icon-color.svg')).exists()).toBe(true);
});

test('a latest tag without a catalogue writes an absent stack', async () => {
  await buildContent({ repo, refs: ['v0.1.0', 'v0.1.1'], out, generated, site });
  expect(JSON.parse(await text(`${generated}/stack.json`))).toEqual({ absent: true });
});
