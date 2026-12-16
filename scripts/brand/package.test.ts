import { afterAll, expect, test } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changedFiles, filesIn, packBrand, publishedTarball } from './package';

const out = mkdtempSync(join(tmpdir(), 'brand-package-'));
afterAll(() => rmSync(out, { recursive: true, force: true }));

const files = (entries: Record<string, string>) =>
  new Map(Object.entries(entries).map(([path, text]) => [path, Buffer.from(text)]));

test('the package is brand/ as it is, with the licence and tokens.json', () => {
  const packed = filesIn(readFileSync(packBrand(out).tarball));
  const brand = readdirSync('brand', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice('brand/'.length));
  expect([...packed.keys()].sort()).toEqual([...brand, 'LICENSE', 'tokens.json'].sort());
  for (const path of brand) expect(packed.get(path)!.equals(readFileSync(join('brand', path)))).toBe(true);
  const tokens = JSON.parse(packed.get('tokens.json')!.toString()) as Record<string, Record<string, string>>;
  expect(tokens.dark['accent-primary']).toBe('#e07a38');
  expect(tokens.light['accent-primary']).toBe('#c2410c');
});

test('names the files that were changed, added or removed', () => {
  const before = files({ same: 'x', changed: 'x', removed: '' });
  const after = files({ same: 'x', changed: 'y', added: '' });
  expect(changedFiles(before, after)).toEqual(['added', 'changed', 'removed']);
});

test('reads a published version, and tells a missing one from a failing registry', async () => {
  using registry = Bun.serve({
    port: 0,
    fetch(request) {
      const { pathname, origin } = new URL(request.url);
      if (pathname === '/@autark8s/brand/1.0.0') return Response.json({ dist: { tarball: `${origin}/brand.tgz` } });
      if (pathname === '/brand.tgz') return new Response('tarball');
      return new Response(null, { status: pathname.endsWith('/2.0.0') ? 404 : 503 });
    },
  });
  const read = (version: string) => publishedTarball('@autark8s/brand', version, registry.url.origin);
  expect(Buffer.from((await read('1.0.0'))!).toString()).toBe('tarball');
  expect(await read('2.0.0')).toBeUndefined();
  await expect(read('3.0.0')).rejects.toThrow('503');
});
