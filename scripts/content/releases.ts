const RELEASE_NOTE = /^docs\/releases\/(v(\d+\.\d+)\.\d+)\.md$/;

// The tag a release-notes file is for, or null when the path is not one.
export function releaseTagOf(path: string): string | null {
  return RELEASE_NOTE.exec(path)?.[1] ?? null;
}

export const releaseUrl = (tag: string): string => `https://github.com/a-h-i/autark8s/releases/tag/${tag}`;

// The docs releases pages a minor's tree once rendered, sent to /releases/ and to each release on GitHub; a live route keeps its page.
export function releaseRedirects(
  prefixes: string[],
  minor: string,
  files: string[],
  live: Set<string>,
): Record<string, string> {
  const targets: Record<string, string> = { releases: '/releases/' };
  for (const path of files) {
    const match = RELEASE_NOTE.exec(path);
    if (match && `v${match[2]}` === minor) targets[`releases/${match[1]}`] = releaseUrl(match[1]);
  }
  const redirects: Record<string, string> = {};
  for (const [route, target] of Object.entries(targets)) {
    if (live.has(route)) continue;
    for (const prefix of prefixes) redirects[`${prefix}/${route}/`] = target;
  }
  return redirects;
}
