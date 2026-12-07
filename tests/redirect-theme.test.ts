import { expect, test } from 'bun:test';
import { themeRedirectPage } from '../src/redirect-theme';

const redirect =
  '<!doctype html><title>Redirecting to: /docs/v0.0/quickstart/</title><meta http-equiv="refresh" content="0;url=/docs/v0.0/quickstart/"><body><a href="/docs/v0.0/quickstart/">Redirecting</a></body>';

test('a redirect page paints dark unless the visitor chose light', () => {
  const page = themeRedirectPage(redirect)!;
  expect(page).toContain('<meta name="color-scheme" content="dark">');
  expect(page).toContain("localStorage.getItem('autark8s-theme')");
  expect(page.indexOf('color-scheme')).toBeLessThan(page.indexOf('http-equiv="refresh"'));
  expect(page).toContain('http-equiv="refresh" content="0;url=/docs/v0.0/quickstart/"');
});

test('a page that is not a redirect is left alone', () => {
  expect(themeRedirectPage('<!doctype html><html><head><title>Quickstart</title></head></html>')).toBeNull();
});
