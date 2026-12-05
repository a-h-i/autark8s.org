import { basename } from 'node:path';

export type ReleaseFile = { path: string; order: number };

const RELEASE = /^docs\/releases\/(v\d+\.\d+)\.(\d+)\.md$/;
const UPGRADE = /^docs\/releases\/upgrading-from-(v\d+\.\d+)\.md$/;

// A minor's release notes, newest patch first, then the guide upgrading into it from the previous minor.
export function releaseFilesFor(minor: string, files: string[], minors: string[]): ReleaseFile[] {
  const releases: { path: string; patch: number }[] = [];
  let guide: string | undefined;
  for (const path of files) {
    const release = RELEASE.exec(path);
    if (release && release[1] === minor) releases.push({ path, patch: Number(release[2]) });
    const upgrade = UPGRADE.exec(path);
    if (upgrade && minors[minors.indexOf(upgrade[1]) - 1] === minor) guide = path;
  }
  releases.sort((a, b) => b.patch - a.patch);
  const paths = releases.map((release) => release.path);
  if (guide) paths.push(guide);
  return paths.map((path, index) => ({ path, order: index + 1 }));
}

// The route of a release note or upgrade guide inside its minor.
export function releaseRoute(path: string): string {
  return `releases/${basename(path, '.md')}`.toLowerCase();
}
