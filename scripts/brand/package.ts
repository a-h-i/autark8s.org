import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { themes } from './tokens';

const REGISTRY = 'https://registry.npmjs.org';

type Files = Map<string, Buffer>;
export type Packed = { name: string; version: string; tarball: string };

const inTempDir = <T>(use: (dir: string) => T): T => {
  const dir = mkdtempSync(join(tmpdir(), 'autark8s-brand-'));
  try {
    return use(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

// Packs brand/, the licence at the root and the generated tokens.json into a tarball in `out`.
export function packBrand(out: string, root = '.'): Packed {
  return inTempDir((dir) => {
    cpSync(join(root, 'brand'), dir, { recursive: true });
    cpSync(join(root, 'LICENSE'), join(dir, 'LICENSE'));
    const tokens = themes(readFileSync(join(dir, 'tokens.css'), 'utf8'));
    writeFileSync(join(dir, 'tokens.json'), `${JSON.stringify(tokens, null, 2)}\n`);
    const { name, version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Packed;
    mkdirSync(out, { recursive: true });
    const file = execFileSync('npm', ['pack', '--silent', '--pack-destination', resolve(out)], {
      cwd: dir,
      encoding: 'utf8',
    }).trim();
    return { name, version, tarball: join(out, file) };
  });
}

export function filesIn(tarball: Uint8Array): Files {
  return inTempDir((dir) => {
    execFileSync('tar', ['-xz', '-C', dir], { input: tarball });
    const entries = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
    return new Map(
      entries.map((entry) => {
        const path = join(entry.parentPath, entry.name);
        return [path.slice(dir.length + '/package/'.length), readFileSync(path)];
      }),
    );
  });
}

// The paths only one side has, or whose contents differ.
export function changedFiles(a: Files, b: Files): string[] {
  const same = (path: string) => a.has(path) && b.has(path) && a.get(path)!.equals(b.get(path)!);
  return [...new Set([...a.keys(), ...b.keys()])].filter((path) => !same(path)).sort();
}

// The published tarball of a version, or undefined when the registry doesn't have the version.
export async function publishedTarball(name: string, version: string, registry = REGISTRY) {
  const manifest = await fetch(`${registry}/${name}/${version}`);
  if (manifest.status === 404) return undefined;
  if (!manifest.ok) throw new Error(`${manifest.url}: ${manifest.status} ${manifest.statusText}`);
  const { dist } = (await manifest.json()) as { dist: { tarball: string } };
  const tarball = await fetch(dist.tarball);
  if (!tarball.ok) throw new Error(`${dist.tarball}: ${tarball.status} ${tarball.statusText}`);
  return new Uint8Array(await tarball.arrayBuffer());
}

if (import.meta.main) {
  const { name, version, tarball } = packBrand(process.argv[2] ?? 'dist-brand');
  const published = await publishedTarball(name, version);
  const changed = published ? changedFiles(filesIn(published), filesIn(readFileSync(tarball))) : [];
  if (changed.length) {
    console.error(`${name}@${version} is published and differs from brand/: ${changed.join(', ')}`);
    console.error('raise the version in brand/package.json');
    process.exit(1);
  }
  console.log(published ? `${name}@${version} is published` : `${name}@${version} is not published yet: ${tarball}`);
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `publish=${!published}\nversion=${version}\n`);
}
