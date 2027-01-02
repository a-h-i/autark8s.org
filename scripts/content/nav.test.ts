import { describe, expect, test } from 'bun:test';
import { defaultNav, parseNav, resolveNav } from './nav';

const titles: Record<string, string> = {};
const titleOf = (path: string) => titles[path] ?? `T:${path}`;
const run = (yaml: string, files: string[]) => resolveNav(parseNav(yaml), files, titleOf, 'v1');

describe('parseNav', () => {
  test('accepts a full file', () => {
    const nav = parseNav(`index: a.md
sections:
  - label: S
    route: s
    index: a.md
    pages:
      - b.md
      - page: c.md
        route: cc
        label: C
        was: [old]
      - glob: d/*.md
      - group: G
        route: g
        index: g/README.md
        pages: [g/x.md]
exclude: [z/**]
`);
    expect(nav.sections[0].pages).toHaveLength(4);
    expect(nav.exclude).toEqual(['z/**']);
  });

  test.each([
    ['unknown top-level key', 'index: a.md\nsections: []\nextra: 1\n'],
    ['unknown page key', 'index: a.md\nsections:\n  - label: S\n    pages:\n      - page: a.md\n        rout: x\n'],
    ['sections not a list', 'index: a.md\nsections: nope\n'],
    ['missing index', 'sections: []\n'],
    ['entry of no known kind', 'index: a.md\nsections:\n  - label: S\n    pages:\n      - { foo: 1 }\n'],
    ['was not a list', 'index: a.md\nsections:\n  - label: S\n    pages:\n      - { page: a.md, was: x }\n'],
    [
      'section collapsed not a boolean',
      'index: a.md\nsections:\n  - label: S\n    collapsed: "yes"\n    pages: [a.md]\n',
    ],
    [
      'group collapsed not a boolean',
      'index: a.md\nsections:\n  - label: S\n    pages:\n      - group: G\n        collapsed: 1\n        pages: [a.md]\n',
    ],
  ])('throws on %s', (_, yaml) => expect(() => parseNav(yaml)).toThrow('nav.yaml'));
});

describe('resolveNav', () => {
  const nav = `index: docs/a.md
sections:
  - label: Start
    pages:
      - page: docs/a.md
        route: start
  - label: Guides
    route: guides
    index: docs/g/README.md
    pages:
      - page: docs/g/z.md
        label: Zed
        was: [guides/zee]
      - glob: docs/g/*.md
      - group: Net
        route: net
        index: docs/g/net/README.md
        pages: [{ glob: docs/g/net/*.md }]
`;
  const files = [
    'docs/a.md',
    'docs/g/README.md',
    'docs/g/b.md',
    'docs/g/z.md',
    'docs/g/A.md',
    'docs/g/net/README.md',
    'docs/g/net/dns.md',
    'other.md',
  ];

  test('routes, labels and order', () => {
    const r = run(nav, files);
    expect(r.errors).toEqual([]);
    expect(r.pages.map((p) => [p.path, p.route, p.label])).toEqual([
      ['docs/a.md', 'start', 'T:docs/a.md'],
      ['docs/g/README.md', 'guides', 'T:docs/g/README.md'],
      ['docs/g/z.md', 'guides/z', 'Zed'],
      ['docs/g/A.md', 'guides/a', 'T:docs/g/A.md'],
      ['docs/g/b.md', 'guides/b', 'T:docs/g/b.md'],
      ['docs/g/net/README.md', 'guides/net', 'T:docs/g/net/README.md'],
      ['docs/g/net/dns.md', 'guides/net/dns', 'T:docs/g/net/dns.md'],
    ]);
    expect(r.index.route).toBe('start');
  });

  test('sidebar nests groups and links into the minor', () => {
    const { sidebar } = run(nav, files);
    expect(sidebar[0]).toEqual({ label: 'Start', link: '/docs/v1/start/' });
    const guides = sidebar[1] as { items: { label: string }[] };
    expect(guides.items.map((i) => i.label)).toEqual([
      'T:docs/g/README.md',
      'Zed',
      'T:docs/g/A.md',
      'T:docs/g/b.md',
      'Net',
    ]);
  });

  test('a route override is one segment under its container', () => {
    const r = run(
      'index: a.md\nsections:\n  - label: S\n    route: s\n    pages:\n      - { page: a.md, route: x }\n      - group: G\n        route: g\n        pages:\n          - { page: b.md, route: y }\n',
      ['a.md', 'b.md'],
    );
    expect(r.pages.map((p) => p.route)).toEqual(['s/x', 's/g/y']);
  });

  test('collapsed is forwarded on sections and groups only when set', () => {
    const r = run(
      'index: a.md\nsections:\n  - label: S\n    collapsed: true\n    pages:\n      - a.md\n      - group: G\n        collapsed: false\n        pages: [b.md]\n      - group: H\n        pages: [c.md]\n',
      ['a.md', 'b.md', 'c.md'],
    );
    const section = r.sidebar[0] as { collapsed?: boolean; items: { label: string; collapsed?: boolean }[] };
    expect(section.collapsed).toBe(true);
    expect(section.items[1].collapsed).toBe(false);
    expect('collapsed' in section.items[2]).toBe(false);
  });

  test('a nav without collapsed emits the same sidebar JSON as before', () => {
    const r = run(
      'index: a.md\nsections:\n  - label: S\n    pages:\n      - a.md\n      - group: G\n        pages: [b.md]\n',
      ['a.md', 'b.md'],
    );
    expect(JSON.stringify(r.sidebar)).toBe(
      '[{"label":"S","items":[{"label":"T:a.md","link":"/docs/v1/a/"},{"label":"G","items":[{"label":"T:b.md","link":"/docs/v1/b/"}]}]}]',
    );
  });

  test('a section with several pages stays a group', () => {
    const r = run('index: a.md\nsections:\n  - label: S\n    pages: [a.md, b.md]\n', ['a.md', 'b.md']);
    expect(r.sidebar[0]).toHaveProperty('items');
  });

  test('a section with an index but no route', () => {
    const r = run('index: a.md\nsections:\n  - label: S\n    index: a.md\n    pages: []\n', ['a.md']);
    expect(r.errors).toEqual(['section S has an index but no route']);
  });

  test('the same was on two pages', () => {
    const r = run(
      'index: a.md\nsections:\n  - label: S\n    pages:\n      - { page: a.md, was: [o] }\n      - { page: b.md, was: [o] }\n',
      ['a.md', 'b.md'],
    );
    expect(r.errors).toEqual(['was o is on both a.md and b.md']);
  });

  test('a glob never picks an excluded file', () => {
    const r = run('index: a.md\nsections:\n  - label: S\n    pages: [{ glob: "*.md" }]\nexclude: [b.md]\n', [
      'a.md',
      'b.md',
    ]);
    expect(r.pages.map((p) => p.path)).toEqual(['a.md']);
  });

  test('entries resolve in file order: a later explicit page a glob already took is listed twice', () => {
    const r = run(
      'index: a.md\nsections:\n  - label: A\n    pages: [{ glob: "*.md" }]\n  - label: B\n    pages: [b.md]\n',
      ['a.md', 'b.md'],
    );
    expect(r.errors).toEqual(['page b.md is listed twice']);
  });

  test('a glob skips pages listed before it', () => {
    const r = run('index: a.md\nsections:\n  - label: A\n    pages: [b.md, { glob: "*.md" }]\n', ['a.md', 'b.md']);
    expect(r.errors).toEqual([]);
    expect(r.pages.map((p) => p.path)).toEqual(['b.md', 'a.md']);
  });

  test('was: becomes a redirect', () => {
    expect(run(nav, files).redirects).toEqual({ '/docs/v1/guides/zee/': '/docs/v1/guides/z/' });
  });

  test('a glob matching nothing is fine and leaves no empty section', () => {
    const r = run(
      'index: docs/a.md\nsections:\n  - label: A\n    pages: [docs/a.md]\n  - label: E\n    pages: [{ glob: nothing/*.md }]\n',
      files,
    );
    expect(r.errors).toEqual([]);
    expect(r.sidebar).toHaveLength(1);
  });

  test('a listed page that is missing', () => {
    expect(run('index: a.md\nsections:\n  - label: S\n    pages: [a.md, gone.md]\n', ['a.md']).errors).toEqual([
      'page gone.md is listed but missing',
    ]);
  });

  test('two pages on one route', () => {
    const r = run(
      'index: a.md\nsections:\n  - label: S\n    pages:\n      - { page: a.md, route: x }\n      - { page: b.md, route: x }\n',
      ['a.md', 'b.md'],
    );
    expect(r.errors).toEqual(['route x is used by both a.md and b.md']);
  });

  test('a file listed twice', () => {
    const r = run('index: a.md\nsections:\n  - label: S\n    pages: [a.md, a.md]\n', ['a.md']);
    expect(r.errors).toEqual(['page a.md is listed twice']);
  });

  test('a was equal to a live route', () => {
    const r = run(
      'index: a.md\nsections:\n  - label: S\n    pages:\n      - { page: a.md, was: [b] }\n      - b.md\n',
      ['a.md', 'b.md'],
    );
    expect(r.errors).toEqual(['was b on a.md is a live route']);
    expect(r.redirects).toEqual({});
  });

  test('an index that is not a listed page', () => {
    const r = run('index: z.md\nsections:\n  - label: S\n    pages: [a.md]\n', ['a.md', 'z.md']);
    expect(r.errors).toEqual(['index z.md is not a listed page']);
  });
});

describe('defaultNav', () => {
  const files = [
    'docs/getting-started.md',
    'docs/runbook-writing-guide.md',
    'docs/image-automation.md',
    'docs/runbooks/README.md',
    'docs/runbooks/Add-App.md',
    'docs/procedures/README.md',
    'docs/releases/v0.1.0.md',
    'design/README.md',
    'design/layout.md',
    'design/assets/cilium/LICENSE.md',
    'design/networking/README.md',
    'design/networking/cni.md',
    'design/storage/topolvm.md',
    'scripts/check',
  ];
  const r = resolveNav(defaultNav(files), files, (p) => p, 'v1');

  test('pages land on today routes', () => {
    expect(r.errors).toEqual([]);
    expect(Object.fromEntries(r.pages.map((p) => [p.path, p.route]))).toEqual({
      'docs/getting-started.md': 'quickstart',
      'docs/runbooks/README.md': 'runbooks',
      'docs/runbooks/Add-App.md': 'runbooks/add-app',
      'docs/procedures/README.md': 'procedures',
      'design/README.md': 'architecture',
      'design/layout.md': 'architecture/layout',
      'design/networking/README.md': 'architecture/networking',
      'design/networking/cni.md': 'architecture/networking/cni',
      'design/storage/topolvm.md': 'architecture/storage/topolvm',
    });
    expect(r.index.route).toBe('quickstart');
  });

  test('sections without files are left out and folder groups are humanised', () => {
    expect(r.sidebar.map((s) => s.label)).toEqual(['Quickstart', 'Runbooks', 'Procedures', 'Architecture']);
    const arch = r.sidebar[3] as { items: { label: string }[] };
    expect(arch.items.map((i) => i.label)).toEqual(['design/README.md', 'design/layout.md', 'Networking', 'Storage']);
  });
});
