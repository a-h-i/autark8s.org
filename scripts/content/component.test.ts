import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readComponentExample } from './component';

function rootWith(cmd: string, patch: string): string {
  const root = mkdtempSync(join(tmpdir(), 'component-'));
  mkdirSync(join(root, 'web-docs'));
  const flows = [{ steps: { command: { cmd }, diff: { patch } } }];
  writeFileSync(join(root, 'web-docs/flows.json'), JSON.stringify({ flows }));
  return root;
}
const ADD_POSTGRES = 'autark8s cluster component add ci infra:cloudnative-pg';

test('a release whose flows do not add the Postgres operator is refused', () => {
  const root = rootWith('autark8s cluster component add ci app:zot', '+++ b/a.yaml\n+  - zot');
  expect(() => readComponentExample(root)).toThrow('no flow adds infra:cloudnative-pg');
});

test('a diff that the page could only show in part is refused', () => {
  const removes = rootWith(ADD_POSTGRES, '--- a/a.yaml\n+++ b/a.yaml\n-  - old\n+  - new');
  expect(() => readComponentExample(removes)).toThrow('removes a line: -  - old');
  expect(() => readComponentExample(rootWith(ADD_POSTGRES, ''))).toThrow('changes no file');
});
