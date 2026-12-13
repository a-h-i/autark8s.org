import { mkdirSync } from 'node:fs';

export async function run(cmd: string[]): Promise<string> {
  const proc = Bun.spawn(cmd, { stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code !== 0) throw new Error(`${cmd.join(' ')} failed: ${err.trim()}`);
  return out;
}

export async function listTags(repo: string): Promise<string[]> {
  const out = await run(['git', '-C', repo, 'tag', '--list']);
  return out.split('\n').filter(Boolean);
}

// Extracts the tree at `ref` into `dir`.
export async function exportTree(repo: string, ref: string, dir: string): Promise<void> {
  mkdirSync(dir, { recursive: true });
  const archive = Bun.spawn(['git', '-C', repo, 'archive', ref], { stdout: 'pipe', stderr: 'pipe' });
  const tar = Bun.spawn(['tar', '-x', '-C', dir], { stdin: archive.stdout, stderr: 'pipe' });
  const [archiveErr, tarErr, archiveCode, tarCode] = await Promise.all([
    new Response(archive.stderr).text(),
    new Response(tar.stderr).text(),
    archive.exited,
    tar.exited,
  ]);
  if (archiveCode !== 0) throw new Error(`git archive ${ref} failed: ${archiveErr.trim()}`);
  if (tarCode !== 0) throw new Error(`tar failed: ${tarErr.trim()}`);
}
