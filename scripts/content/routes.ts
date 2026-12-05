// Repository path prefix to the route prefix it renders under, in one version.
const SECTIONS: [string, string][] = [
  ['docs/runbooks/', 'runbooks'],
  ['docs/procedures/', 'procedures'],
  ['docs/troubleshooting/', 'troubleshooting'],
  ['docs/releases/', 'releases'],
  ['design/', 'architecture'],
];

// Returns the route inside a version, or null when the path is not rendered.
export function routeFor(repoPath: string): string | null {
  if (repoPath === 'docs/getting-started.md') return 'quickstart';
  if (!repoPath.endsWith('.md') || repoPath.startsWith('design/assets/')) return null;
  const section = SECTIONS.find(([prefix]) => repoPath.startsWith(prefix));
  if (!section) return null;
  const [prefix, route] = section;
  const rest = repoPath.slice(prefix.length, -'.md'.length).replace(/(^|\/)README$/i, '');
  return [route, rest].filter(Boolean).join('/').toLowerCase();
}
