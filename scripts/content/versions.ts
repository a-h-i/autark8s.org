export type Version = { minor: string; tag: string; latest: boolean };

const RELEASE_TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

// Newest patch per minor from release tags, newest minor first; the first is latest.
export function selectVersions(tags: string[]): Version[] {
  const newestPerMinor = new Map<string, [number, number, number]>();
  for (const tag of tags) {
    const match = RELEASE_TAG.exec(tag);
    if (!match) continue;
    const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number];
    const minorKey = `${major}.${minor}`;
    const current = newestPerMinor.get(minorKey);
    if (!current || patch > current[2]) newestPerMinor.set(minorKey, [major, minor, patch]);
  }
  const sorted = [...newestPerMinor.values()].sort(([aMaj, aMin], [bMaj, bMin]) => bMaj - aMaj || bMin - aMin);
  return sorted.map(([major, minor, patch], index) => ({
    minor: `v${major}.${minor}`,
    tag: `v${major}.${minor}.${patch}`,
    latest: index === 0,
  }));
}

export const LATEST = 'latest';

// The docs URL segment a version is served under.
export const slotOf = (version: Version): string => (version.latest ? LATEST : version.minor);
