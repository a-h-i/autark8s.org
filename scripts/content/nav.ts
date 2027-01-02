import { posix } from 'node:path';
import { parse } from 'yaml';

export type NavPage = { path: string; route: string; label: string; was: string[] };
export type SidebarItem =
  { label: string; link: string } | { label: string; items: SidebarItem[]; collapsed?: boolean };

type PageEntry = { page: string; route?: string; label?: string; was?: string[] };
type GlobEntry = { glob: string };
type GroupEntry = { group: string; route?: string; index?: string; collapsed?: boolean; pages: NavEntry[] };
type NavEntry = PageEntry | GlobEntry | GroupEntry;
type NavSection = { label: string; route?: string; index?: string; collapsed?: boolean; pages: NavEntry[] };
export type Nav = { index: string; sections: NavSection[]; exclude: string[] };

export type ResolvedNav = {
  pages: NavPage[];
  index: NavPage;
  sidebar: SidebarItem[];
  redirects: Record<string, string>;
  errors: string[];
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function fail(where: string, message: string): never {
  throw new Error(`nav.yaml ${where}: ${message}`);
}

function checkKeys(value: Record<string, unknown>, allowed: string[], where: string): void {
  for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(where, `unknown key "${key}"`);
}

function text(value: unknown, where: string): string {
  if (typeof value !== 'string' || value === '') fail(where, 'expected a non-empty string');
  return value;
}

function optionalText(value: unknown, where: string): string | undefined {
  return value === undefined ? undefined : text(value, where);
}

function optionalBoolean(value: unknown, where: string): boolean | undefined {
  if (value !== undefined && typeof value !== 'boolean') fail(where, 'expected true or false');
  return value;
}

function textList(value: unknown, where: string): string[] {
  if (!Array.isArray(value)) fail(where, 'expected a list');
  return (value as unknown[]).map((item, i) => text(item, `${where}[${i}]`));
}

function parseEntry(value: unknown, where: string): NavEntry {
  if (typeof value === 'string') return { page: text(value, where) };
  if (!isObject(value)) return fail(where, 'expected a path or a mapping');
  if ('group' in value) {
    checkKeys(value, ['group', 'route', 'index', 'collapsed', 'pages'], where);
    return {
      group: text(value.group, `${where}.group`),
      route: optionalText(value.route, `${where}.route`),
      index: optionalText(value.index, `${where}.index`),
      collapsed: optionalBoolean(value.collapsed, `${where}.collapsed`),
      pages: parseEntries(value.pages, `${where}.pages`),
    };
  }
  if ('glob' in value) {
    checkKeys(value, ['glob'], where);
    return { glob: text(value.glob, `${where}.glob`) };
  }
  if ('page' in value) {
    checkKeys(value, ['page', 'route', 'label', 'was'], where);
    return {
      page: text(value.page, `${where}.page`),
      route: optionalText(value.route, `${where}.route`),
      label: optionalText(value.label, `${where}.label`),
      was: value.was === undefined ? undefined : textList(value.was, `${where}.was`),
    };
  }
  return fail(where, 'expected one of page, glob or group');
}

function parseEntries(value: unknown, where: string): NavEntry[] {
  if (!Array.isArray(value)) fail(where, 'expected a list');
  return (value as unknown[]).map((entry, i) => parseEntry(entry, `${where}[${i}]`));
}

function parseSection(value: unknown, where: string): NavSection {
  if (!isObject(value)) return fail(where, 'expected a mapping');
  checkKeys(value, ['label', 'route', 'index', 'collapsed', 'pages'], where);
  return {
    label: text(value.label, `${where}.label`),
    route: optionalText(value.route, `${where}.route`),
    index: optionalText(value.index, `${where}.index`),
    collapsed: optionalBoolean(value.collapsed, `${where}.collapsed`),
    pages: parseEntries(value.pages, `${where}.pages`),
  };
}

// Parses the text of web-docs/nav.yaml, throwing on a shape it does not know.
export function parseNav(source: string): Nav {
  const root: unknown = parse(source);
  if (!isObject(root)) return fail('', 'expected a mapping');
  checkKeys(root, ['$schema', 'index', 'sections', 'exclude'], '');
  if (!Array.isArray(root.sections)) fail('sections', 'expected a list');
  return {
    index: text(root.index, 'index'),
    sections: (root.sections as unknown[]).map((section, i) => parseSection(section, `sections[${i}]`)),
    exclude: root.exclude === undefined ? [] : textList(root.exclude, 'exclude'),
  };
}

function humanise(name: string): string {
  const words = name.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// The layout used for a tag without web-docs/nav.yaml, given every file at the tag.
export function defaultNav(files: string[]): Nav {
  const has = (path: string) => files.includes(path);
  const folders = [
    ...new Set(files.filter((f) => /^design\/(?!assets\/)[^/]+\/.+\.md$/.test(f)).map((f) => f.split('/')[1])),
  ].sort();
  const folder = (name: string): NavSection | null => {
    const prefix = `docs/${name}/`;
    if (!files.some((f) => f.startsWith(prefix) && f.endsWith('.md') && !f.slice(prefix.length).includes('/')))
      return null;
    return {
      label: humanise(name),
      route: name,
      index: has(`${prefix}README.md`) ? `${prefix}README.md` : undefined,
      pages: [{ glob: `${prefix}*.md` }],
    };
  };
  const architecture: NavSection | null =
    files.some((f) => /^design\/[^/]+\.md$/.test(f)) || folders.length
      ? {
          label: 'Architecture',
          route: 'architecture',
          index: has('design/README.md') ? 'design/README.md' : undefined,
          pages: [
            { glob: 'design/*.md' },
            ...folders.map((name) => ({
              group: humanise(name),
              route: name.toLowerCase(),
              index: has(`design/${name}/README.md`) ? `design/${name}/README.md` : undefined,
              pages: [{ glob: `design/${name}/*.md` }],
            })),
          ],
        }
      : null;
  const sections = [
    has('docs/getting-started.md')
      ? { label: 'Quickstart', pages: [{ page: 'docs/getting-started.md', route: 'quickstart' }] }
      : null,
    folder('runbooks'),
    folder('procedures'),
    folder('troubleshooting'),
    architecture,
  ].filter((section): section is NavSection => section !== null);
  return { index: 'docs/getting-started.md', sections, exclude: [] };
}

const collapsedOf = ({ collapsed }: { collapsed?: boolean }) => (collapsed === undefined ? {} : { collapsed });

const joinRoute = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('/');

// Applies the nav to the files at a tag: routes, labels, sidebar, redirects from `was:` and the errors found.
export function resolveNav(nav: Nav, files: string[], titleOf: (path: string) => string, slot: string): ResolvedNav {
  const errors: string[] = [];
  const pages: NavPage[] = [];
  const taken = new Set<string>();
  const byRoute = new Map<string, string>();
  const excluded = nav.exclude.map((pattern) => new Bun.Glob(pattern));
  const link = (page: NavPage): SidebarItem => ({ label: page.label, link: `/docs/${slot}/${page.route}/` });

  const addPage = (path: string, container: string, set: Partial<PageEntry> = {}): SidebarItem[] => {
    if (taken.has(path)) {
      errors.push(`page ${path} is listed twice`);
      return [];
    }
    taken.add(path);
    if (!files.includes(path)) {
      errors.push(`page ${path} is listed but missing`);
      return [];
    }
    const name = posix.basename(path, '.md').toLowerCase();
    const route = set.route
      ? joinRoute(container, set.route)
      : name === 'readme'
        ? container
        : joinRoute(container, name);
    const other = byRoute.get(route);
    if (other !== undefined) {
      errors.push(`route ${route} is used by both ${other} and ${path}`);
      return [];
    }
    byRoute.set(route, path);
    const page = { path, route, label: set.label ?? titleOf(path), was: set.was ?? [] };
    pages.push(page);
    return [link(page)];
  };

  const addEntries = (entries: NavEntry[], container: string): SidebarItem[] =>
    entries.flatMap((entry): SidebarItem[] => {
      if ('page' in entry) return addPage(entry.page, container, entry);
      if ('glob' in entry) {
        const glob = new Bun.Glob(entry.glob);
        return files
          .filter((file) => glob.match(file) && !taken.has(file) && !excluded.some((pattern) => pattern.match(file)))
          .sort()
          .flatMap((file) => addPage(file, container));
      }
      const route = joinRoute(container, entry.route);
      const items = [
        ...(entry.index ? addPage(entry.index, container, { route: entry.route }) : []),
        ...addEntries(entry.pages, route),
      ];
      return items.length ? [{ label: entry.group, items, ...collapsedOf(entry) }] : [];
    });

  const sidebar = nav.sections.flatMap((section): SidebarItem[] => {
    const route = section.route ?? '';
    if (section.index && !section.route) errors.push(`section ${section.label} has an index but no route`);
    const items = [
      ...(section.index ? addPage(section.index, '', { route: section.route }) : []),
      ...addEntries(section.pages, route),
    ];
    if (!items.length) return [];
    return items.length === 1 && !section.route && 'link' in items[0]
      ? [{ label: section.label, link: items[0].link }]
      : [{ label: section.label, items, ...collapsedOf(section) }];
  });

  const redirects: Record<string, string> = {};
  const wasOf = new Map<string, string>();
  for (const page of pages) {
    for (const was of page.was) {
      if (byRoute.has(was)) errors.push(`was ${was} on ${page.path} is a live route`);
      else if (wasOf.has(was)) errors.push(`was ${was} is on both ${wasOf.get(was)} and ${page.path}`);
      else {
        wasOf.set(was, page.path);
        redirects[`/docs/${slot}/${was}/`] = `/docs/${slot}/${page.route}/`;
      }
    }
  }

  let index = pages.find((page) => page.path === nav.index);
  if (!index) {
    errors.push(`index ${nav.index} is not a listed page`);
    index = pages[0] ?? { path: nav.index, route: '', label: '', was: [] };
  }
  return { pages, index, sidebar, redirects, errors };
}
