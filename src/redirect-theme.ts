import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { THEME_KEY } from './theme';

const REDIRECT = /^<!doctype html><title>Redirecting to: /i;
const head =
  '<meta name="color-scheme" content="dark">' +
  `<script>try{if(localStorage.getItem('${THEME_KEY}')==='light')document.documentElement.style.colorScheme='light'}catch{}</script>`;

// The redirect page with the site's theme applied before first paint, or null when the page is not one.
export function themeRedirectPage(html: string): string | null {
  if (!REDIRECT.test(html)) return null;
  return html.replace(/<title>/i, `${head}<title>`);
}

function* htmlFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith('.html')) yield path;
  }
}

// Astro integration: themes every redirect page the build wrote.
export const redirectTheme = () => ({
  name: 'redirect-theme',
  hooks: {
    'astro:build:done': ({ dir }: { dir: URL }) => {
      for (const file of htmlFiles(dir.pathname)) {
        const themed = themeRedirectPage(readFileSync(file, 'utf8'));
        if (themed) writeFileSync(file, themed);
      }
    },
  },
});
