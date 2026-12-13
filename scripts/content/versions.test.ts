import { test, expect } from 'bun:test';
import { selectVersions } from './versions';

test('newest patch per minor, rc skipped, newest first', () => {
  expect(selectVersions(['v0.1.0', 'v0.1.2', 'v0.1.1', 'v0.2.0-rc.1', 'v0.2.0', 'foo'])).toEqual([
    { minor: 'v0.2', tag: 'v0.2.0', latest: true },
    { minor: 'v0.1', tag: 'v0.1.2', latest: false },
  ]);
});
test('a patch of an older line, published after a newer major, rebuilds only that line', () => {
  expect(selectVersions(['v1.0.0', 'v1.0.2', 'v0.0.4', 'v0.0.5'])).toEqual([
    { minor: 'v1.0', tag: 'v1.0.2', latest: true },
    { minor: 'v0.0', tag: 'v0.0.5', latest: false },
  ]);
});
test('numeric ordering', () => {
  expect(selectVersions(['v0.9.3', 'v0.10.0'])[0]).toEqual({ minor: 'v0.10', tag: 'v0.10.0', latest: true });
});
test('only release candidates gives no versions', () => {
  expect(selectVersions(['v0.1.0-rc.1'])).toEqual([]);
});
