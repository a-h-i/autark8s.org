import { afterEach, beforeEach, expect, test } from 'bun:test';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repo = resolve(import.meta.dir, '..');
const LOUD = 'const a = "x"\n';
const QUIET = "const a = 'x';\n";

let co: string;

const env = () => {
  const clean = { ...process.env };
  for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX']) delete clean[name];
  return clean;
};
const git = (...args: string[]) => {
  const r = Bun.spawnSync(['git', '-C', co, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { env: env() });
  return { status: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
};
const hook = (...args: string[]) => {
  const r = Bun.spawnSync([join(co, 'scripts/pre-commit'), ...args], { cwd: co, env: env() });
  return { status: r.exitCode, err: r.stderr.toString() };
};
const write = (name: string, content: string) => writeFileSync(join(co, name), content);
const read = (name: string) => readFileSync(join(co, name), 'utf8');

beforeEach(() => {
  co = mkdtempSync(join(tmpdir(), 'pre-commit-'));
  mkdirSync(join(co, 'scripts'));
  cpSync(join(repo, 'scripts/pre-commit'), join(co, 'scripts/pre-commit'));
  symlinkSync(join(repo, 'node_modules'), join(co, 'node_modules'));
  write('.prettierrc.yaml', 'singleQuote: true\n');
  write('.prettierignore', 'ignored.ts\n');
  write('a.ts', QUIET);
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'first');
});

afterEach(() => rmSync(co, { recursive: true, force: true }));

test('refuses a staged file Prettier would change, formats it in place and names it', () => {
  write('b.ts', LOUD);
  git('add', 'b.ts');
  const r = hook();
  expect(r.status).toBe(1);
  expect(r.err).toContain('git add b.ts');
  expect(read('b.ts')).toBe(QUIET);
  expect(git('show', ':b.ts').out).toBe(LOUD);
});

test('passes once the formatted file is staged', () => {
  write('b.ts', LOUD);
  git('add', 'b.ts');
  hook();
  git('add', 'b.ts');
  expect(hook()).toEqual({ status: 0, err: '' });
});

test('an unformatted file that is not staged neither refuses the commit nor is touched', () => {
  write('stray.ts', LOUD);
  write('b.ts', QUIET);
  git('add', 'b.ts');
  expect(hook().status).toBe(0);
  expect(read('stray.ts')).toBe(LOUD);
});

test('judges the staged content, not the unstaged change on top of it', () => {
  write('a.ts', LOUD);
  git('add', 'a.ts');
  write('a.ts', QUIET);
  const r = hook();
  expect(r.status).toBe(1);
  expect(r.err).toContain('Left alone');
  expect(r.err).toContain('a.ts');
  expect(read('a.ts')).toBe(QUIET);
});

test('a staged file that is formatted passes even with an unformatted change in the working tree', () => {
  write('a.ts', QUIET + 'const b = 1;\n');
  git('add', 'a.ts');
  write('a.ts', LOUD);
  expect(hook().status).toBe(0);
  expect(read('a.ts')).toBe(LOUD);
});

test('a file in .prettierignore is not judged', () => {
  write('ignored.ts', LOUD);
  git('add', 'ignored.ts');
  expect(hook().status).toBe(0);
  expect(read('ignored.ts')).toBe(LOUD);
});

test('a file Prettier has no parser for is not judged', () => {
  write('data.bin', 'a   b');
  git('add', 'data.bin');
  expect(hook().status).toBe(0);
});

test('a file Prettier cannot parse refuses the commit with its message', () => {
  write('broken.ts', 'const = ;\n');
  git('add', 'broken.ts');
  const r = hook();
  expect(r.status).toBe(1);
  expect(r.err).toContain('broken.ts');
});

test('an empty commit passes', () => {
  expect(hook().status).toBe(0);
});

test('--install writes a hook that refuses a commit, and a second install changes nothing', () => {
  expect(hook('--install').status).toBe(0);
  const hookFile = join(co, '.git/hooks/pre-commit');
  const first = readFileSync(hookFile, 'utf8');
  expect(hook('--install').status).toBe(0);
  expect(readFileSync(hookFile, 'utf8')).toBe(first);
  expect(existsSync(`${hookFile}.old`)).toBe(false);

  write('b.ts', LOUD);
  git('add', 'b.ts');
  const commit = git('commit', '-q', '-m', 'second');
  expect(commit.status).toBe(1);
  expect(commit.err).toContain('git add b.ts');
  expect(git('log', '--oneline').out.trim().split('\n')).toHaveLength(1);
});

test('--install moves a different existing hook to pre-commit.old', () => {
  const hookFile = join(co, '.git/hooks/pre-commit');
  mkdirSync(join(co, '.git/hooks'), { recursive: true });
  writeFileSync(hookFile, '#!/bin/sh\necho mine\n');
  chmodSync(hookFile, 0o755);
  expect(hook('--install').status).toBe(0);
  expect(readFileSync(`${hookFile}.old`, 'utf8')).toContain('echo mine');
  expect(readFileSync(hookFile, 'utf8')).toContain('scripts/pre-commit');
});

test('a formatted commit goes through the installed hook', () => {
  hook('--install');
  write('b.ts', QUIET);
  git('add', 'b.ts');
  expect(git('commit', '-q', '-m', 'second').status).toBe(0);
});
