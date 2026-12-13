import { test, expect } from 'bun:test';
import { rewriteLink, rewriteLinks, type LinkContext } from './links';

const ctx: LinkContext = {
  version: { minor: 'v0.2', tag: 'v0.2.1', latest: true },
  fromRepoPath: 'docs/runbooks/README.md',
  routes: new Map([
    ['docs/procedures/README.md', 'procedures'],
    ['docs/procedures/install-a-host.md', 'procedures/install-a-host'],
    ['docs/getting-started.md', 'quickstart'],
    ['docs/releases/v0.1.2.md', 'releases/v0.1.2'],
    ['docs/runbook-writing-guide.md', ''],
    ['tests/scripts/check.bats', ''],
    ['tests/scripts/helpers/a.bash', ''],
  ]),
  releaseMinor: (p) => (p === 'docs/releases/v0.1.2.md' ? 'v0.1' : null),
  routesByMinor: new Map([['v0.1', new Set(['releases/v0.1.2'])]]),
  slotOf: (minor) => (minor === 'v0.2' ? 'latest' : minor),
};

test.each([
  ['../procedures/install-a-host.md#before', '/docs/latest/procedures/install-a-host/#before'],
  ['../procedures/', '/docs/latest/procedures/'],
  ['../procedures/README.md', '/docs/latest/procedures/'],
  ['../getting-started.md', '/docs/latest/quickstart/'],
  ['../../tests/scripts/check.bats', 'https://github.com/a-h-i/autark8s/blob/v0.2.1/tests/scripts/check.bats'],
  ['../runbook-writing-guide.md', 'https://github.com/a-h-i/autark8s/blob/v0.2.1/docs/runbook-writing-guide.md'],
  ['../../tests/scripts/', 'https://github.com/a-h-i/autark8s/tree/v0.2.1/tests/scripts'],
  ['../releases/v0.1.2.md', '/docs/v0.1/releases/v0.1.2/'],
  ['https://talos.dev/x', 'https://talos.dev/x'],
  ['mailto:a@b.c', 'mailto:a@b.c'],
  ['#local', '#local'],
])('%s', (href, out) => expect(rewriteLink(href, ctx)).toEqual({ href: out }));

test('a missing in-scope page is unresolved', () => {
  expect(rewriteLink('../procedures/gone.md', ctx)).toEqual({ unresolved: '../procedures/gone.md' });
});

test('links inside code are left alone', () => {
  expect(rewriteLinks('`[a](../procedures/)`', ctx).markdown).toBe('`[a](../procedures/)`');
  const fenced = '```md\n[a](../procedures/)\n```';
  expect(rewriteLinks(fenced, ctx).markdown).toBe(fenced);
});

test('inline links, titles and reference definitions are rewritten', () => {
  const md =
    'See [p](../procedures/ "T") and [`c`](../getting-started.md#x).\n\n[ref]: ../procedures/install-a-host.md\n';
  expect(rewriteLinks(md, ctx)).toEqual({
    markdown:
      'See [p](/docs/latest/procedures/ "T") and [`c`](/docs/latest/quickstart/#x).\n\n[ref]: /docs/latest/procedures/install-a-host/\n',
    unresolved: [],
  });
});

test('images are untouched and unresolved links are collected and left as is', () => {
  const md = '![i](../x.png) [g](../procedures/gone.md)';
  expect(rewriteLinks(md, ctx)).toEqual({ markdown: md, unresolved: ['../procedures/gone.md'] });
});
