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

test('no link stays no link', () => {
  expect(inSection('/docs/latest/quickstart/', undefined)).toBeUndefined();
});

test('a page keeps the sidebar order inside its version', () => {
  const page = '/docs/latest/runbooks/new-app/';
  const links = paginate(page, { prev: link('/docs/latest/quickstart/'), next: link('/docs/v0.1/quickstart/') });
  expect([links.prev?.href, links.next?.href]).toEqual(['/docs/latest/quickstart/', undefined]);
});
