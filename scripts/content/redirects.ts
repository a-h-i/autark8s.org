import { LATEST, slotOf, type Version } from './versions';

const page = (slot: string, route: string) => `/docs/${slot}/${route}/`;

// Maps unversioned, latest-minor, index and missing-from-latest docs paths to the page they live at, merged with the renames the navs declare.
export function redirectsFor(
  versions: Version[],
  routes: Record<string, string[]>,
  index: Record<string, string>,
  renames: Record<string, string>,
): Record<string, string> {
  const redirects: Record<string, string> = {};
  const latest = versions.find((version) => version.latest);
  if (latest) {
    const live = new Set(routes[LATEST] ?? []);
    const home = page(LATEST, index[LATEST]);
    redirects['/docs/'] = redirects[`/docs/${latest.minor}/`] = home;
    for (const route of live)
      redirects[`/docs/${route}/`] = redirects[`/docs/${latest.minor}/${route}/`] = page(LATEST, route);
    for (const version of versions) {
      if (version.latest) continue;
      const slot = slotOf(version);
      for (const route of routes[slot] ?? []) {
        const from = page(LATEST, route);
        if (!live.has(route) && !(from in redirects)) redirects[from] = page(slot, route);
      }
    }
  }
  for (const version of versions)
    redirects[`/docs/${slotOf(version)}/`] = page(slotOf(version), index[slotOf(version)]);
  return { ...redirects, ...renames };
}
