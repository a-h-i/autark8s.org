import { expect, test } from 'bun:test';
import { releaseRedirects, releaseTagOf } from './releases';

const files = [
  'docs/releases/v0.1.0.md',
  'docs/releases/v0.1.1.md',
  'docs/releases/v0.2.0.md',
  'docs/releases/next.md',
  'README.md',
];

test('sends the old releases index to the releases page, and each note of the minor to its GitHub release', () => {
  expect(releaseRedirects(['/docs/v0.1'], 'v0.1', files, new Set())).toEqual({
    '/docs/v0.1/releases/': '/releases/',
    '/docs/v0.1/releases/v0.1.0/': 'https://github.com/a-h-i/autark8s/releases/tag/v0.1.0',
    '/docs/v0.1/releases/v0.1.1/': 'https://github.com/a-h-i/autark8s/releases/tag/v0.1.1',
  });
});

test('writes each redirect under every prefix', () => {
  const redirects = releaseRedirects(['/docs/latest', '/docs/v0.2', '/docs'], 'v0.2', files, new Set());
  expect(redirects['/docs/releases/v0.2.0/']).toBe('https://github.com/a-h-i/autark8s/releases/tag/v0.2.0');
  expect(redirects['/docs/latest/releases/']).toBe('/releases/');
  expect(redirects['/docs/v0.2/releases/v0.2.0/']).toBe('https://github.com/a-h-i/autark8s/releases/tag/v0.2.0');
});

test('a docs page on the route keeps it', () => {
  expect(releaseRedirects(['/docs/v0.1'], 'v0.1', files, new Set(['releases']))).not.toHaveProperty(
    '/docs/v0.1/releases/',
  );
});

test('reads the tag of a release-notes file only', () => {
  expect(releaseTagOf('docs/releases/v0.1.2.md')).toBe('v0.1.2');
  expect(releaseTagOf('docs/releases/next.md')).toBeNull();
  expect(releaseTagOf('docs/other/v0.1.2.md')).toBeNull();
});
