import type { Version } from './versions';

const page = (minor: string, route: string) => `/docs/${minor}/${route}/`;

// Maps unversioned, latest and index docs paths to the page they live at, merged with the renames the navs declare.
export function redirectsFor(versions: Version[], routes: Record<string, string[]>, index: Record<string, string>, renames: Record<string, string>): Record<string, string> {
  const redirects: Record<string, string> = {};
  const latest = versions.find((version) => version.latest);
  if (latest) {
    redirects['/docs/'] = redirects['/docs/latest/'] = page(latest.minor, index[latest.minor]);
    for (const route of routes[latest.minor] ?? []) {
      redirects[`/docs/${route}/`] = redirects[`/docs/latest/${route}/`] = page(latest.minor, route);
    }
  }
  for (const { minor } of versions) redirects[`/docs/${minor}/`] = page(minor, index[minor]);
  return { ...redirects, ...renames };
}
