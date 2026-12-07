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
