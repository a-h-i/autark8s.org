import { test, expect } from 'bun:test';
import { releaseFilesFor } from './releases';

const files = [
  'docs/releases/v0.1.0.md',
  'docs/releases/v0.1.1.md',
  'docs/releases/v0.2.0.md',
  'docs/releases/upgrading-from-v0.1.md',
];
test('a minor shows its own releases and the guide into it', () => {
  expect(releaseFilesFor('v0.2', files, ['v0.2', 'v0.1']).map((f) => f.path)).toEqual([
    'docs/releases/v0.2.0.md',
    'docs/releases/upgrading-from-v0.1.md',
  ]);
});
test('newest patch first', () => {
  expect(releaseFilesFor('v0.1', files, ['v0.2', 'v0.1']).map((f) => f.path)).toEqual([
    'docs/releases/v0.1.1.md',
    'docs/releases/v0.1.0.md',
  ]);
});
test('patch numbers compare numerically', () => {
  const tagged = ['docs/releases/v0.1.9.md', 'docs/releases/v0.1.10.md'];
  expect(releaseFilesFor('v0.1', tagged, ['v0.1']).map((f) => f.path)).toEqual([
    'docs/releases/v0.1.10.md',
    'docs/releases/v0.1.9.md',
  ]);
});
test('order numbers the output from 1', () => {
  expect(releaseFilesFor('v0.2', files, ['v0.2', 'v0.1']).map((f) => f.order)).toEqual([1, 2]);
});
test('other files are ignored', () => {
  expect(releaseFilesFor('v0.1', [...files, 'README.md'], ['v0.2', 'v0.1']).map((f) => f.path)).toEqual([
    'docs/releases/v0.1.1.md',
    'docs/releases/v0.1.0.md',
  ]);
});
