import { test, expect } from 'bun:test';
import { titleOf, toPage } from './page';

test('title is plain text of the first heading', () => {
  expect(titleOf('# The `check` script and [tests](x.md)\n\nBody')).toBe('The check script and tests');
});
test('page drops the heading and adds front matter', () => {
  const out = toPage('# Hosts\n\nBody', { banner: 'b', canonical: 'https://autark8s.org/docs/v0.2/x/', order: 3 });
  expect(out).toStartWith('---\n');
  expect(out).toContain('title: Hosts');
  expect(out).not.toContain('# Hosts');
  expect(out).toContain('rel: canonical');
});
