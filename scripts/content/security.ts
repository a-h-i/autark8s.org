import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from './git';

const KEY_PATH = '.github/security-key.asc';
const VALID_DAYS = 90;

// Writes security.txt and the OpenPGP key it names, from the repository's main branch.
export async function writeSecurityTxt(repo: string, dir: string, site: string, now: Date): Promise<void> {
  const key = await run(['git', '-C', repo, 'show', `main:${KEY_PATH}`]);
  const expires = new Date(now.getTime() + VALID_DAYS * 86_400_000).toISOString().replace(/\.\d+Z$/, 'Z');
  const lines = [
    'Contact: mailto:security@autark8s.org',
    'Contact: https://github.com/a-h-i/autark8s/security/advisories/new',
    `Expires: ${expires}`,
    `Encryption: ${site}/.well-known/security-key.asc`,
    'Policy: https://github.com/a-h-i/autark8s/blob/main/SECURITY.md',
    'Preferred-Languages: en',
    `Canonical: ${site}/.well-known/security.txt`,
  ];
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'security.txt'), `${lines.join('\n')}\n`);
  writeFileSync(join(dir, 'security-key.asc'), key);
}
