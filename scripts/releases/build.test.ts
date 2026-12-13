import { expect, test } from 'bun:test';
import { listedReleases, type GithubRelease } from './build';

const release = (tag: string, over: Partial<GithubRelease> = {}): GithubRelease => ({
  tag_name: tag,
  draft: false,
  prerelease: false,
  published_at: '2026-12-13T17:05:07Z',
  html_url: `https://github.com/a-h-i/autark8s/releases/tag/${tag}`,
  ...over,
});

test('lists published releases, highest version first, the first latest', () => {
  const listed = listedReleases([release('v0.0.9'), release('v0.1.0'), release('v0.0.10')]);
  expect(listed.map((r) => r.tag)).toEqual(['v0.1.0', 'v0.0.10', 'v0.0.9']);
  expect(listed.map((r) => r.latest)).toEqual([true, false, false]);
});

test('a patch published after a newer minor still sorts by version', () => {
  const listed = listedReleases([
    release('v0.2.0', { published_at: '2026-12-01T00:00:00Z' }),
    release('v0.1.5', { published_at: '2026-12-10T00:00:00Z' }),
  ]);
  expect(listed.map((r) => r.tag)).toEqual(['v0.2.0', 'v0.1.5']);
});

test('leaves out drafts, prereleases and tags that are not vX.Y.Z', () => {
  const listed = listedReleases([
    release('v0.1.0'),
    release('v0.2.0', { draft: true, published_at: null }),
    release('v0.2.0-rc.1', { prerelease: true }),
    release('nightly'),
  ]);
  expect(listed.map((r) => r.tag)).toEqual(['v0.1.0']);
});

test('gives the publish date and the release page', () => {
  expect(listedReleases([release('v0.1.0')])).toEqual([
    {
      tag: 'v0.1.0',
      published: '2026-12-13',
      url: 'https://github.com/a-h-i/autark8s/releases/tag/v0.1.0',
      latest: true,
    },
  ]);
});

test('no published release gives an empty list', () => {
  expect(listedReleases([release('v0.1.0-rc.1', { prerelease: true })])).toEqual([]);
});
