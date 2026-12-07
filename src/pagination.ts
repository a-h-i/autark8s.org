type Link = { href: string };

// The part of a version's docs a path is in: its release notes, or everything else.
const sectionOf = (path: string) => {
  const [, version, first] = /^\/docs\/([^/]+)\/(?:([^/]+)\/)?/.exec(path) ?? [];
  return version && `${version}/${first === 'releases' ? 'releases' : 'docs'}`;
};

// A previous or next link, kept only when it stays in the page's own version and on its side of the release notes.
export function inSection<T extends Link>(path: string, link?: T): T | undefined {
  const section = sectionOf(path);
  return link && section && sectionOf(link.href) === section ? link : undefined;
}

const isReleasesIndex = (path: string) => /^\/docs\/[^/]+\/releases\/$/.test(path);
const isReleaseNote = (path: string) => /^\/docs\/[^/]+\/releases\/[^/]+\//.test(path);

// The previous and next links of a page, from the two the sidebar's order gives it. Documentation pages keep
// that order. The sidebar lists release notes newest first, and they are read from older to newer: so a
// release's two links swap, the newest one has no next, and the index that lists them all has neither.
export function paginate<T extends Link>(path: string, sidebar: { prev?: T; next?: T }): { prev?: T; next?: T } {
  const prev = inSection(path, sidebar.prev);
  const next = inSection(path, sidebar.next);
  if (isReleasesIndex(path)) return {};
  if (!isReleaseNote(path)) return { prev, next };
  return { prev: next, next: prev && isReleasesIndex(prev.href) ? undefined : prev };
}
