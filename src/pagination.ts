type Link = { href: string };

const versionOf = (path: string) => /^\/docs\/([^/]+)\//.exec(path)?.[1];

// A previous or next link, kept only when it stays in the page's own version.
export function inSection<T extends Link>(path: string, link?: T): T | undefined {
  const version = versionOf(path);
  return link && version && versionOf(link.href) === version ? link : undefined;
}

// The previous and next links of a page, from the two the sidebar's order gives it.
export function paginate<T extends Link>(path: string, sidebar: { prev?: T; next?: T }): { prev?: T; next?: T } {
  return { prev: inSection(path, sidebar.prev), next: inSection(path, sidebar.next) };
}
