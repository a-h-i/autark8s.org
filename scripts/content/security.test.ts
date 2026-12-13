import { expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeSecurityTxt } from './security';

function git(dir: string, ...args: string[]): void {
  const r = Bun.spawnSync([
    'git',
    '-C',
    dir,
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@t',
    '-c',
    'commit.gpgsign=false',
    ...args,
  ]);
  if (r.exitCode !== 0) throw new Error(r.stderr.toString());
}

function repoWithKey(key: string | null): string {
  const repo = mkdtempSync(join(tmpdir(), 'security-repo-'));
  git(repo, 'init', '-b', 'main');
  Bun.spawnSync(['mkdir', '-p', join(repo, '.github')]);
  writeFileSync(join(repo, key === null ? 'README.md' : '.github/security-key.asc'), key ?? 'readme');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-m', 'init');
  return repo;
}

test('publishes the key on main beside a security.txt that names it', async () => {
  const out = mkdtempSync(join(tmpdir(), 'security-out-'));
  await writeSecurityTxt(repoWithKey('KEY ON MAIN\n'), out, 'https://autark8s.org', new Date('2026-12-10T00:00:00Z'));
  const txt = readFileSync(join(out, 'security.txt'), 'utf8');
  expect(readFileSync(join(out, 'security-key.asc'), 'utf8')).toBe('KEY ON MAIN\n');
  expect(txt).toContain('Contact: mailto:security@autark8s.org\n');
  expect(txt).toContain('Encryption: https://autark8s.org/.well-known/security-key.asc\n');
  expect(txt).toContain('Expires: 2027-03-10T00:00:00Z\n');
});

test('fails when main has no key', async () => {
  const out = mkdtempSync(join(tmpdir(), 'security-out-'));
  await expect(writeSecurityTxt(repoWithKey(null), out, 'https://autark8s.org', new Date())).rejects.toThrow();
});
