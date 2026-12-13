import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { annotatedPaths } from '../../src/data/repo-tree';
import { exportTree, listTags, run } from './git';
import { rewriteLinks, type LinkContext } from './links';
import { titleOf, toPage } from './page';
import { tabGroups, TabsError } from './tabs';
import { defaultNav, parseNav, resolveNav, type Nav, type ResolvedNav, type SidebarItem } from './nav';
import { redirectsFor } from './redirects';
import { releaseFilesFor, releaseRoute } from './releases';
import { missingPaths, summariseTopology, type TopologyFile } from './topology';
import { copyLogos, readStack } from './stack';
import { writeSecurityTxt } from './security';
import { LATEST, selectVersions, slotOf, type Version } from './versions';

export type BuildOptions = {
  repo: string;
  refs?: string[];
  out: string;
  generated: string;
  logos?: string;
  site: string;
  annotated?: (clusters: string[], hosts: string[]) => string[];
};
export type BuildResult = { versions: Version[]; warnings: string[] };

type Page = { path: string; route: string; order?: number };
type VersionSet = { version: Version; dir: string; pages: Page[]; routes: Map<string, string>; nav: ResolvedNav };

const DEV_REF = 'main';
// Stands in a page for the release tag of its docs set; in the set built from main, for the latest release's.
export const TAG_MARKER = '@AUTARK8S_TAG@';
const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;
const RELEASE_FILE = /^docs\/releases\/(v\d+\.\d+)\.\d+\.md$/;
const UPGRADE_FILE = /^docs\/releases\/upgrading-from-(v\d+\.\d+)\.md$/;

async function chooseVersions(repo: string, refs?: string[]): Promise<Version[]> {
  if (!refs) return selectVersions(await listTags(repo));
  for (const ref of refs) {
    if (ref !== DEV_REF && !RELEASE_TAG.test(ref))
      throw new Error(`AUTARK8S_REFS entry is neither a vX.Y.Z tag nor main: ${ref}`);
  }
  const released = selectVersions(refs);
  if (!refs.includes(DEV_REF)) return released;
  return [...released, { minor: 'dev', tag: DEV_REF, latest: released.length === 0 }];
}

async function listFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  for await (const file of new Bun.Glob('**/*').scan({ cwd: dir, dot: true, onlyFiles: true })) files.push(file);
  return files.sort();
}

function planPages(version: Version, files: string[], minors: string[], nav: ResolvedNav): Page[] {
  const releases = releaseFilesFor(version.minor, files, minors).map((file) => ({
    path: file.path,
    route: releaseRoute(file.path),
    order: file.order,
  }));
  return [...nav.pages.map(({ path, route }) => ({ path, route })), ...releases];
}

function releaseMinorOf(path: string, minors: string[]): string | null {
  const release = RELEASE_FILE.exec(path);
  if (release) return release[1];
  const upgrade = UPGRADE_FILE.exec(path);
  return upgrade ? (minors[minors.indexOf(upgrade[1]) - 1] ?? null) : null;
}

function routeMap(files: string[], pages: Page[]): Map<string, string> {
  const routes = new Map(pages.map((page) => [page.path, page.route]));
  const rendered = (path: string) =>
    path.startsWith('docs/releases/') && path.endsWith('.md') ? releaseRoute(path) : '';
  return new Map(files.map((path) => [path, routes.get(path) ?? rendered(path)]));
}

function readNav(dir: string, files: string[], minor: string, problems: string[]): Nav {
  if (!files.includes('web-docs/nav.yaml')) return defaultNav(files);
  try {
    return parseNav(readFileSync(join(dir, 'web-docs/nav.yaml'), 'utf8'));
  } catch (error) {
    problems.push(`${minor} nav: ${(error as Error).message}`);
    return defaultNav(files);
  }
}

// A malformed tab group fails the build in the latest minor; an older minor warns and keeps the markers as plain text.
function withTabs(source: string, where: string, problems: string[], latest: boolean): string {
  try {
    return tabGroups(source);
  } catch (error) {
    if (!(error instanceof TabsError)) throw error;
    const message = `${where}:${error.line}: ${error.message}`;
    if (latest) throw new Error(message, { cause: error });
    problems.push(message);
    return source;
  }
}

const filePath = (page: Page): string => `${page.route}.md`;

function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function releasesIndex(minor: string, slot: string, links: { text: string; route: string }[]): string {
  const body = links.length
    ? links.map((link) => `- [${link.text}](/docs/${slot}/${link.route}/)`).join('\n')
    : `No releases are published for ${minor} yet.`;
  return `# Releases\n\n${body}\n`;
}

function bannerFor(minor: string, latest: string, target: string): string {
  return `You're reading ${minor}; the latest is <a href="/docs/${LATEST}/${target}/">${latest}</a>.`;
}

export async function buildContent(options: BuildOptions): Promise<BuildResult> {
  const { repo, out, generated, site } = options;
  const versions = await chooseVersions(repo, options.refs);
  const minors = versions.filter((v) => v.minor !== 'dev').map((v) => v.minor);
  const latest = versions.find((v) => v.latest);
  if (!latest) throw new Error('no versions to build');
  const tagOf = (version: Version) =>
    version.minor !== 'dev' ? version.tag : latest.minor !== 'dev' ? latest.tag : 'dev';
  const slots = new Map(versions.map((version) => [version.minor, slotOf(version)]));
  const slot = (minor: string) => slots.get(minor) ?? minor;
  const temp = mkdtempSync(join(tmpdir(), 'autark8s-content-'));
  try {
    const sets: VersionSet[] = [];
    const warnings: string[] = [];
    const errors: string[] = [];
    for (const version of versions) {
      const { minor } = version;
      const problems = version.latest ? errors : warnings;
      const dir = join(temp, minor);
      await exportTree(repo, version.tag, dir);
      const files = await listFiles(dir);
      const resolve = (nav: Nav) =>
        resolveNav(nav, files, (path) => titleOf(readFileSync(join(dir, path), 'utf8')), slot(minor));
      let nav = resolve(readNav(dir, files, minor, problems));
      problems.push(...nav.errors.map((message) => `${minor} nav: ${message}`));
      if (!nav.pages.length && !version.latest) {
        warnings.push(`${minor} nav: lists no pages, using the default layout`);
        nav = resolve(defaultNav(files));
      }
      if (!nav.pages.length) throw new Error(`${minor}: nav lists no pages`);
      const pages = planPages(version, files, minors, nav);
      sets.push({ version, dir, pages, routes: routeMap(files, pages), nav });
    }
    if (errors.length) throw new Error(`nav errors in the latest minor:\n${errors.join('\n')}`);
    const routesByMinor = new Map(
      sets.map((set) => [set.version.minor, new Set([...set.pages.map((p) => p.route), 'releases'])]),
    );
    const latestSet = sets.find((set) => set.version.latest)!;
    const latestRoutes = routesByMinor.get(latest.minor)!;
    const indexes = Object.fromEntries(sets.map((set) => [set.version.minor, set.nav.index.route]));

    rmSync(out, { recursive: true, force: true });
    for (const set of sets) {
      const { minor } = set.version;
      const releaseLinks: { text: string; route: string; order: number }[] = [];
      for (const page of set.pages) {
        const raw = readFileSync(join(set.dir, page.path), 'utf8').replaceAll(TAG_MARKER, tagOf(set.version));
        const source = withTabs(raw, `${minor} ${page.path}`, warnings, set.version.latest);
        const title = titleOf(source);
        if (!title) throw new Error(`${minor} ${page.path}: page has no # heading`);
        const ctx: LinkContext = {
          version: set.version,
          fromRepoPath: page.path,
          routes: set.routes,
          releaseMinor: (path) => releaseMinorOf(path, minors),
          routesByMinor,
          slotOf: slot,
        };
        const rewritten = rewriteLinks(source, ctx);
        for (const href of rewritten.unresolved)
          (set.version.latest ? errors : warnings).push(`${minor} ${page.route}: ${href}`);

        const inLatest = latestRoutes.has(page.route);
        const own = `${site}/docs/${slot(minor)}/${page.route}/`;
        write(
          join(out, slot(minor), filePath(page)),
          toPage(rewritten.markdown, {
            banner: set.version.latest
              ? undefined
              : bannerFor(minor, latest.minor, inLatest ? page.route : indexes[latest.minor]),
            canonical: inLatest ? `${site}/docs/${LATEST}/${page.route}/` : own,
            order: page.order,
          }),
        );
        if (page.order !== undefined) {
          const upgrade = UPGRADE_FILE.test(page.path);
          releaseLinks.push({
            text: upgrade ? title : basename(page.path, '.md'),
            route: page.route,
            order: page.order,
          });
        }
      }
      releaseLinks.sort((a, b) => a.order - b.order);
      const inLatest = latestRoutes.has('releases');
      write(
        join(out, slot(minor), 'releases/index.md'),
        toPage(releasesIndex(minor, slot(minor), releaseLinks), {
          banner: set.version.latest ? undefined : bannerFor(minor, latest.minor, 'releases'),
          canonical: `${site}/docs/${inLatest ? LATEST : slot(minor)}/releases/`,
          order: 0,
        }),
      );
    }
    if (errors.length) throw new Error(`unresolved links in the latest minor:\n${errors.join('\n')}`);

    mkdirSync(generated, { recursive: true });
    const routes = Object.fromEntries([...routesByMinor].map(([minor, set]) => [slot(minor), [...set].sort()]));
    const sidebar: Record<string, SidebarItem[]> = Object.fromEntries(
      sets.map((set) => [slotOf(set.version), set.nav.sidebar]),
    );
    const index = Object.fromEntries(Object.entries(indexes).map(([minor, route]) => [slot(minor), route]));
    const unversioned = Object.fromEntries(
      latestSet.nav.pages.flatMap((page) =>
        page.was.flatMap((was) =>
          [`/docs/${was}/`, `/docs/${latest.minor}/${was}/`].map((from) => [from, `/docs/${LATEST}/${page.route}/`]),
        ),
      ),
    );
    const renames = Object.fromEntries([
      ...sets.flatMap((set) => Object.entries(set.nav.redirects)),
      ...Object.entries(unversioned),
    ]);
    writeFileSync(
      join(generated, 'versions.json'),
      `${JSON.stringify({ versions: versions.map((version) => ({ ...version, slot: slotOf(version) })), routes, sidebar, index }, null, 2)}\n`,
    );
    writeFileSync(
      join(generated, 'redirects.json'),
      `${JSON.stringify(redirectsFor(versions, routes, index, renames), null, 2)}\n`,
    );
    const stack = readStack(latestSet.dir);
    writeFileSync(join(generated, 'stack.json'), `${JSON.stringify(stack, null, 2)}\n`);
    if (options.logos) copyLogos(latestSet.dir, stack, options.logos);
    if (options.annotated)
      await writeTopology(
        sets.find((set) => set.version.latest)!,
        generated,
        options.annotated,
      );
    return { versions, warnings };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const PROJECT_ROOT = 'examples/reference';

async function readTopologyDir(root: string, dir: string): Promise<TopologyFile[]> {
  const folder = join(root, PROJECT_ROOT, 'topology', dir);
  const names = existsSync(folder) ? (await listFiles(folder)).filter((name) => name.endsWith('.yaml')) : [];
  return names.map((name) => ({ path: `topology/${dir}/${name}`, text: readFileSync(join(folder, name), 'utf8') }));
}

async function writeTopology(
  set: VersionSet,
  generated: string,
  annotated: (clusters: string[], hosts: string[]) => string[],
): Promise<void> {
  const topology = await summariseTopology(
    await readTopologyDir(set.dir, 'hosts'),
    await readTopologyDir(set.dir, 'clusters'),
    await readTopologyDir(set.dir, 'vswitches'),
  );
  const files = await listFiles(set.dir);
  const exists = (path: string) => {
    const full = `${PROJECT_ROOT}/${path}`;
    return files.some((file) => file === full || file.startsWith(full.endsWith('/') ? full : `${full}/`));
  };
  const missing = missingPaths(
    annotated(
      topology.clusters,
      topology.hosts.map((host) => host.name),
    ),
    exists,
  );
  if (missing.length)
    throw new Error(`${set.version.tag}: annotated paths missing from the tree:\n${missing.join('\n')}`);
  writeFileSync(join(generated, 'topology.json'), `${JSON.stringify(topology, null, 2)}\n`);
}

async function cachedClone(url: string): Promise<string> {
  const dir = '.content-cache/autark8s.git';
  if (existsSync(dir)) {
    await run(['git', '-C', dir, 'remote', 'set-url', 'origin', url]);
  } else {
    await run(['git', 'clone', '--mirror', url, dir]);
    await run(['git', '-C', dir, 'config', '--replace-all', 'remote.origin.fetch', '+refs/heads/*:refs/heads/*']);
    await run(['git', '-C', dir, 'config', '--add', 'remote.origin.fetch', '+refs/tags/*:refs/tags/*']);
  }
  await run(['git', '-C', dir, 'remote', 'update', '--prune']);
  return dir;
}

if (import.meta.main) {
  const source = process.env.AUTARK8S_REPO ?? 'https://github.com/a-h-i/autark8s.git';
  const listed = (process.env.AUTARK8S_REFS ?? '')
    .split(',')
    .map((ref) => ref.trim())
    .filter(Boolean);
  const refs = listed.length ? listed : undefined;
  const repo = existsSync(source) ? source : await cachedClone(source);
  const { versions, warnings } = await buildContent({
    repo,
    refs,
    out: 'src/content/docs/docs',
    generated: 'src/generated',
    logos: 'public/stack-logos',
    site: 'https://autark8s.org',
    annotated: annotatedPaths,
  });
  await writeSecurityTxt(repo, 'public/.well-known', 'https://autark8s.org', new Date());
  for (const warning of warnings) console.warn(`warning: ${warning}`);
  console.log(`built ${versions.map((v) => `${v.minor} (${v.tag})`).join(', ')}; ${warnings.length} warnings`);
}
