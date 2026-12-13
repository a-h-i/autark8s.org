import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export type GithubRelease = {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  html_url: string;
};
export type Release = { tag: string; published: string; url: string; latest: boolean };

const REPO = 'a-h-i/autark8s';
const VERSION = /^v(\d+)\.(\d+)\.(\d+)$/;

const parts = (tag: string) => VERSION.exec(tag)!.slice(1).map(Number);
const newerFirst = (a: string, b: string) => {
  const [x, y] = [parts(a), parts(b)];
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
};

// The published vX.Y.Z releases, highest version first; the first is the latest.
export function listedReleases(raw: GithubRelease[]): Release[] {
  return raw
    .filter(
      (release) => !release.draft && !release.prerelease && release.published_at && VERSION.test(release.tag_name),
    )
    .sort((a, b) => newerFirst(a.tag_name, b.tag_name))
    .map((release, index) => ({
      tag: release.tag_name,
      published: release.published_at!.slice(0, 10),
      url: release.html_url,
      latest: index === 0,
    }));
}

async function fetchReleases(token = process.env.GH_TOKEN): Promise<GithubRelease[]> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const all: GithubRelease[] = [];
  for (let page = 1; ; page++) {
    const response = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`, {
      headers,
    });
    if (!response.ok) throw new Error(`GitHub releases: ${response.status} ${response.statusText}`);
    const batch = (await response.json()) as GithubRelease[];
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}

if (import.meta.main) {
  const fixture = process.env.AUTARK8S_RELEASES;
  const raw = fixture ? (JSON.parse(readFileSync(fixture, 'utf8')) as GithubRelease[]) : await fetchReleases();
  const releases = listedReleases(raw);
  const out = 'src/generated/releases.json';
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(releases, null, 2)}\n`);
  console.log(`releases: ${releases.length} published`);
}
