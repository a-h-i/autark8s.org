import { posix } from 'node:path';
import type { Version } from './versions';
import { routeFor } from './routes';

export type LinkContext = {
  version: Version;
  fromRepoPath: string;
  routes: Map<string, string>;
  releaseMinor: (repoPath: string) => string | null;
  routesByMinor: Map<string, Set<string>>;
};

type Rewritten = { href: string } | { unresolved: string };

const GITHUB = 'https://github.com/a-h-i/autark8s';
const EXTERNAL = /^([a-z][a-z0-9+.-]*:|\/\/)/i;

function pageUrl(minor: string, route: string, anchor: string): string {
  return `/docs/${minor}/${route}/${anchor}`;
}

// Resolves a directory link to its README when it has one.
function resolveTarget(path: string, ctx: LinkContext): string {
  if (ctx.routes.has(path)) return path;
  const readme = posix.join(path, 'README.md');
  return ctx.routes.has(readme) ? readme : path;
}

function hasFilesUnder(dir: string, ctx: LinkContext): boolean {
  for (const key of ctx.routes.keys()) if (key.startsWith(`${dir}/`)) return true;
  return false;
}

export function rewriteLink(href: string, ctx: LinkContext): Rewritten {
  if (href.startsWith('#') || EXTERNAL.test(href)) return { href };
  const hashAt = href.indexOf('#');
  const target = hashAt === -1 ? href : href.slice(0, hashAt);
  const anchor = hashAt === -1 ? '' : href.slice(hashAt);
  if (!target) return { href };

  const base = posix.dirname(ctx.fromRepoPath);
  const joined = target.startsWith('/') ? target.slice(1) : posix.join(base, target);
  const path = resolveTarget(posix.normalize(joined).replace(/\/$/, ''), ctx);
  const route = ctx.routes.get(path);

  if (route === undefined) {
    return hasFilesUnder(path, ctx)
      ? { href: `${GITHUB}/tree/${ctx.version.tag}/${path}${anchor}` }
      : { unresolved: href };
  }
  if (route === '' || routeFor(path) === null) {
    return { href: `${GITHUB}/blob/${ctx.version.tag}/${path}${anchor}` };
  }
  const minor = ctx.releaseMinor(path) ?? ctx.version.minor;
  if (minor !== ctx.version.minor && ctx.routesByMinor.get(minor)?.has(route) === false) {
    return { unresolved: href };
  }
  return { href: pageUrl(minor, route, anchor) };
}

// Same-length copy with code span contents blanked, so link syntax inside them is not matched.
function maskCodeSpans(line: string): string {
  return line.replace(/(`+)[^`]([\s\S]*?[^`])?\1(?!`)/g, (m) => '\0'.repeat(m.length));
}

const INLINE = /(?<!!)(\[[^\]]*\]\(\s*)(<[^>]*>|[^\s)]+)/g;
const DEFINITION = /^( {0,3}\[[^\]]+\]:\s*)(<[^>]*>|\S+)/;

function rewriteLine(line: string, ctx: LinkContext, unresolved: string[]): string {
  const masked = maskCodeSpans(line);
  const spans: { start: number; end: number }[] = [];
  const definition = DEFINITION.exec(masked);
  if (definition) {
    spans.push({ start: definition[1].length, end: definition[1].length + definition[2].length });
  } else {
    for (const m of masked.matchAll(INLINE)) {
      const start = m.index + m[1].length;
      spans.push({ start, end: start + m[2].length });
    }
  }
  let out = '';
  let cursor = 0;
  for (const { start, end } of spans) {
    const raw = line.slice(start, end);
    const angled = raw.startsWith('<');
    const result = rewriteLink(angled ? raw.slice(1, -1) : raw, ctx);
    out += line.slice(cursor, start);
    if ('href' in result) out += angled ? `<${result.href}>` : result.href;
    else {
      unresolved.push(result.unresolved);
      out += raw;
    }
    cursor = end;
  }
  return out + line.slice(cursor);
}

export function rewriteLinks(markdown: string, ctx: LinkContext): { markdown: string; unresolved: string[] } {
  const unresolved: string[] = [];
  let fence: string | null = null;
  const lines = markdown.split('\n').map((line) => {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      return line;
    }
    if (marker) {
      fence = marker;
      return line;
    }
    return rewriteLine(line, ctx, unresolved);
  });
  return { markdown: lines.join('\n'), unresolved };
}
