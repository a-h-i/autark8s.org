// Matches docs routes under any version slot other than /docs/latest/.
export function isArchivedDocsPath(pathname: string): boolean {
  if (!pathname.startsWith('/docs/')) return false;
  return pathname !== '/docs/latest' && !pathname.startsWith('/docs/latest/');
}

// Includes marketing pages and /docs/latest/ in the sitemap, excluding archived doc versions and 404.
export function includeInSitemap(url: string): boolean {
  const { pathname } = new URL(url);
  if (pathname === '/404' || pathname === '/404/' || pathname === '/404.html') return false;
  return !isArchivedDocsPath(pathname);
}
