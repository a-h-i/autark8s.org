import { describe, expect, it } from 'bun:test';
import { includeInSitemap, isArchivedDocsPath } from '../src/sitemap';

describe('isArchivedDocsPath', () => {
  it('treats older minor and dev docs slots as archived', () => {
    expect(isArchivedDocsPath('/docs/v0.0/quickstart/')).toBe(true);
    expect(isArchivedDocsPath('/docs/v0.1/runbooks/add-an-app/')).toBe(true);
    expect(isArchivedDocsPath('/docs/v1.2/')).toBe(true);
    expect(isArchivedDocsPath('/docs/dev/quickstart/')).toBe(true);
  });

  it('keeps latest docs and non-docs pages non-archived', () => {
    expect(isArchivedDocsPath('/docs/latest/')).toBe(false);
    expect(isArchivedDocsPath('/docs/latest/quickstart/')).toBe(false);
    expect(isArchivedDocsPath('/')).toBe(false);
    expect(isArchivedDocsPath('/vision/')).toBe(false);
    expect(isArchivedDocsPath('/support/')).toBe(false);
    expect(isArchivedDocsPath('/releases/')).toBe(false);
  });
});

describe('includeInSitemap', () => {
  it('keeps marketing pages and latest docs', () => {
    for (const url of [
      'https://autark8s.org/',
      'https://autark8s.org/vision/',
      'https://autark8s.org/support/',
      'https://autark8s.org/releases/',
      'https://autark8s.org/docs/latest/quickstart/',
    ]) {
      expect(includeInSitemap(url)).toBe(true);
    }
  });

  it('excludes archived doc versions and 404 routes', () => {
    for (const url of [
      'https://autark8s.org/docs/v0.0/quickstart/',
      'https://autark8s.org/docs/v0.1/runbooks/add-an-app/',
      'https://autark8s.org/docs/dev/quickstart/',
      'https://autark8s.org/404/',
      'https://autark8s.org/404.html',
    ]) {
      expect(includeInSitemap(url)).toBe(false);
    }
  });
});
