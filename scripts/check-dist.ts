import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const OWN_ORIGIN = 'https://autark8s.org';
const NAVIGATION_RELS = new Set(['canonical', 'alternate', 'sitemap', 'author', 'license', 'me', 'next', 'prev']);

const isExternal = (url: string): boolean => {
  if (!/^(https?:)?\/\//i.test(url)) return false;
  return url !== OWN_ORIGIN && !url.startsWith(`${OWN_ORIGIN}/`);
};

const attributes = (tag: string): Map<string, string> => {
  const found = new Map<string, string>();
  for (const m of tag.matchAll(/([^\s=<>/"']+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    found.set(m[1].toLowerCase(), m[2] ?? m[3] ?? m[4]);
  }
  return found;
};

const srcsetUrls = (srcset: string): string[] =>
  srcset
    .split(',')
    .map((candidate) => candidate.trim().split(/\s+/)[0])
    .filter(Boolean);

const cssUrls = (css: string): string[] => [
  ...[...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/gi)].map((m) => m[1] ?? m[2] ?? m[3]),
  ...[...css.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m[1] ?? m[2]),
];

const htmlRequests = (html: string): string[] => {
  const urls: string[] = [];
  for (const [tag, name] of html.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*>/gi)) {
    const attrs = attributes(tag);
    const kind = name.toLowerCase();
    if (kind === 'link') {
      const rels = (attrs.get('rel') ?? '').toLowerCase().split(/\s+/);
      if (!rels.every((rel) => NAVIGATION_RELS.has(rel)) && attrs.has('href')) urls.push(attrs.get('href')!);
    } else if (['script', 'img', 'iframe', 'video', 'audio', 'source'].includes(kind) && attrs.has('src')) {
      urls.push(attrs.get('src')!);
    }
    if ((kind === 'img' || kind === 'source') && attrs.has('srcset')) urls.push(...srcsetUrls(attrs.get('srcset')!));
    if (attrs.has('style')) urls.push(...cssUrls(attrs.get('style')!));
  }
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) urls.push(...cssUrls(m[1]));
  return urls;
};

export function externalRequests(html: string, css: string[]): string[] {
  return [...htmlRequests(html), ...css.flatMap(cssUrls)].filter(isExternal);
}

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
  );

if (import.meta.main) {
  const dist = process.argv[2] ?? 'dist';
  let offences = 0;
  for (const file of filesUnder(dist)) {
    const text = file.endsWith('.html') || file.endsWith('.css') ? readFileSync(file, 'utf8') : null;
    if (text === null) continue;
    const urls = file.endsWith('.html') ? externalRequests(text, []) : externalRequests('', [text]);
    for (const url of urls) console.log(`${file}: ${url}`);
    offences += urls.length;
  }
  if (offences > 0) {
    console.error(`${offences} external request(s) in ${dist}`);
    process.exit(1);
  }
  console.log(`No external requests in ${dist}`);
}
