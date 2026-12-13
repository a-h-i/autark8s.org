import type { GithubRelease } from '../../scripts/releases/build';

const release = (tag: string, published: string, over: Partial<GithubRelease> = {}): GithubRelease => ({
  tag_name: tag,
  draft: false,
  prerelease: false,
  published_at: published,
  html_url: `https://github.com/a-h-i/autark8s/releases/tag/${tag}`,
  ...over,
});

// Two published releases of v0.2, one of v0.1, and a prerelease that is left out.
export function releasesFixture(): GithubRelease[] {
  return [
    release('v0.3.0-rc.1', '2026-12-12T00:00:00Z', { prerelease: true }),
    release('v0.2.1', '2026-12-11T00:00:00Z'),
    release('v0.2.0', '2026-12-09T00:00:00Z'),
    release('v0.1.1', '2026-12-01T00:00:00Z'),
  ];
}
