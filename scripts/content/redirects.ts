import type { Version } from './versions';

export type Renames = Record<string, Record<string, string>>;

const page = (minor: string, route: string) => `/docs/${minor}/${route}/`;

// Maps unversioned, index and renamed docs paths to the page they now live at.
export function redirectsFor(versions: Version[], routes: Record<string, string[]>, renames: Renames): Record<string, string> {
  const redirects: Record<string, string> = {};
  const latest = versions.find((version) => version.latest);
  if (latest) {
    redirects['/docs/'] = page(latest.minor, 'quickstart');
    for (const route of routes[latest.minor] ?? []) redirects[`/docs/${route}/`] = page(latest.minor, route);
  }
  for (const { minor } of versions) redirects[`/docs/${minor}/`] = page(minor, 'quickstart');
  for (const [minor, moved] of Object.entries(renames)) {
    for (const [from, to] of Object.entries(moved)) redirects[page(minor, from)] = page(minor, to);
  }
  return redirects;
}
