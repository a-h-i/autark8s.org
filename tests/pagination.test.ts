import { expect, test } from 'bun:test';
import { inSection, paginate } from '../src/pagination';

const link = (href: string) => ({ href, label: 'x' });

test('a link to another page of the same version stays', () => {
  expect(inSection('/docs/v0.1/runbooks/new-app/', link('/docs/v0.1/quickstart/'))?.href).toBe(
    '/docs/v0.1/quickstart/',
  );
  expect(inSection('/docs/latest/quickstart/', link('/docs/latest/runbooks/new-app/'))?.href).toBe(
    '/docs/latest/runbooks/new-app/',
  );
});

test('a link to another version is dropped', () => {
  expect(inSection('/docs/v0.1/quickstart/', link('/docs/v0.0/troubleshooting/x/'))).toBeUndefined();
  expect(inSection('/docs/latest/quickstart/', link('/docs/v0.1/quickstart/'))).toBeUndefined();
});

test('the release notes do not link back to a documentation page', () => {
  expect(inSection('/docs/latest/releases/', link('/docs/latest/troubleshooting/pod-cant-reach/'))).toBeUndefined();
  expect(inSection('/docs/v0.1/releases/v0-1-2/', link('/docs/v0.1/troubleshooting/pod-cant-reach/'))).toBeUndefined();
});

test('the last documentation page does not link on to the release notes', () => {
  expect(inSection('/docs/latest/troubleshooting/pod-cant-reach/', link('/docs/latest/releases/'))).toBeUndefined();
});

test('the release notes of one version link to each other', () => {
  expect(inSection('/docs/latest/releases/', link('/docs/latest/releases/v0-1-2/'))?.href).toBe(
    '/docs/latest/releases/v0-1-2/',
  );
  expect(inSection('/docs/v0.1/releases/v0-1-2/', link('/docs/v0.1/releases/'))?.href).toBe('/docs/v0.1/releases/');
});

test('a page named like the release notes elsewhere is documentation', () => {
  expect(inSection('/docs/latest/contributing/releases/', link('/docs/latest/quickstart/'))?.href).toBe(
    '/docs/latest/quickstart/',
  );
});

test('no link stays no link', () => {
  expect(inSection('/docs/latest/quickstart/', undefined)).toBeUndefined();
});

// The sidebar lists a version's release notes as: the index, the releases newest first, the upgrade guide.
const index = link('/docs/latest/releases/');
const newest = link('/docs/latest/releases/v0.2.1/');
const oldest = link('/docs/latest/releases/v0.2.0/');
const guide = link('/docs/latest/releases/upgrading-from-v0.1/');
const lastDocs = link('/docs/latest/troubleshooting/pod-cant-reach/');
const hrefs = (links: { prev?: { href: string }; next?: { href: string } }) => [links.prev?.href, links.next?.href];

test('the index of the release notes has neither link', () => {
  expect(hrefs(paginate(index.href, { prev: lastDocs, next: newest }))).toEqual([undefined, undefined]);
});

test('a release links back to the older one and on to the newer one', () => {
  expect(hrefs(paginate(oldest.href, { prev: newest, next: guide }))).toEqual([guide.href, newest.href]);
});

test('the newest release has no next, and never links to the index', () => {
  expect(hrefs(paginate(newest.href, { prev: index, next: oldest }))).toEqual([oldest.href, undefined]);
});

test('the upgrade guide comes before the first release of its version', () => {
  expect(hrefs(paginate(guide.href, { prev: oldest, next: undefined }))).toEqual([undefined, oldest.href]);
});

test('a version with one release has no links on it', () => {
  expect(
    hrefs(paginate('/docs/v0.0/releases/v0.0.1/', { prev: link('/docs/v0.0/releases/'), next: undefined })),
  ).toEqual([undefined, undefined]);
});

test('a documentation page keeps the sidebar order, and stops before the release notes', () => {
  const page = '/docs/latest/runbooks/new-app/';
  expect(hrefs(paginate(page, { prev: link('/docs/latest/quickstart/'), next: lastDocs }))).toEqual([
    '/docs/latest/quickstart/',
    lastDocs.href,
  ]);
  expect(hrefs(paginate(lastDocs.href, { prev: link(page), next: index }))).toEqual([page, undefined]);
});
