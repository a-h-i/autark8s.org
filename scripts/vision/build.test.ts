import { expect, test } from 'bun:test';
import { buildVision } from './build';
import { fixtureSource, type StateFixture } from './github';

const yaml = `
initiatives:
  - { id: a, name: From one to two, short: A, role: R, text: T, hinge: true }
  - { id: b, name: From three to four, short: B, role: R, text: T }
items:
  - { id: done, name: N, short: S, summary: Y, initiative: a, why: W, gives: G, costs: C, issue: 1 }
  - { id: dropped, name: N, short: S, summary: Y, initiative: a, why: W, issue: 2 }
  - { id: open, name: N, short: S, summary: Y, initiative: b, why: W, issue: 3 }
  - { id: old, name: N, short: S, summary: Y, initiative: b, why: W, release: v0.0.1 }
  - { id: loose, name: N, short: S, summary: Y, initiative: b, why: W }
milestones:
  - { id: m1, order: 1, name: One, outcome: O, release: v0.0.2, items: [old] }
  - { id: m3, order: 3, name: Three, outcome: O, milestone: 2, items: [open] }
  - { id: m2, order: 2, name: Two, outcome: O, milestone: 1, items: [done] }
drawbacks:
  - { id: d1, name: D, summary: S, eased: E, planned: P, accepted: A }
`;

const state = (over: Partial<StateFixture> = {}) =>
  fixtureSource({
    issues: {
      1: { state: 'closed', stateReason: 'completed' },
      2: { state: 'closed', stateReason: 'not_planned' },
      3: { state: 'open', stateReason: null },
    },
    milestones: { 1: { state: 'open' }, 2: { state: 'open' } },
    ...over,
  });

test('an issue closed as completed is shipped; not_planned and open are not', async () => {
  const data = await buildVision(yaml, state());
  const shipped = Object.fromEntries(data.items.map((item) => [item.id, item.shipped]));
  expect(shipped).toEqual({ done: true, dropped: false, open: false, old: true, loose: false });
});

test('carries gives and costs when present and null otherwise, plus drawbacks', async () => {
  const data = await buildVision(yaml, state());
  expect(data.items.find((item) => item.id === 'done')).toMatchObject({ gives: 'G', costs: 'C' });
  expect(data.items.find((item) => item.id === 'dropped')).toMatchObject({ gives: null, costs: null });
  expect(data.drawbacks).toEqual([{ id: 'd1', name: 'D', summary: 'S', eased: 'E', planned: 'P', accepted: 'A' }]);
});

test('a release item is shipped without asking GitHub', async () => {
  const source = fixtureSource({ issues: {}, milestones: {} });
  const noIssues = yaml
    .replace(/, issue: \d/g, '')
    .replace('milestone: 2', 'release: v0.0.3')
    .replace('milestone: 1', 'release: v0.0.2');
  const data = await buildVision(noIssues, source);
  expect(data.items.every((item) => item.shipped === (item.id === 'old'))).toBe(true);
});

test('counts shipped items per initiative', async () => {
  const data = await buildVision(yaml, state());
  const counts = Object.fromEntries(data.initiatives.map((i) => [i.id, [i.shipped, i.total]]));
  expect(counts).toEqual({ a: [1, 2], b: [1, 3] });
});

test('splits the initiative name into from and to', async () => {
  const data = await buildVision(yaml, state());
  expect(data.initiatives[1]).toMatchObject({ from: 'three', to: 'four' });
});

test('a release names a shipped milestone; the first open one is next, the rest after', async () => {
  const data = await buildVision(yaml, state());
  expect(data.milestones.map((m) => [m.id, m.status])).toEqual([
    ['m1', 'shipped'],
    ['m2', 'next'],
    ['m3', 'after'],
  ]);
});

test('a closed GitHub milestone is shipped', async () => {
  const data = await buildVision(yaml, state({ milestones: { 1: { state: 'closed' }, 2: { state: 'open' } } }));
  expect(data.milestones.map((m) => [m.id, m.status])).toEqual([
    ['m1', 'shipped'],
    ['m2', 'shipped'],
    ['m3', 'next'],
  ]);
});

test('a failed fetch fails the build', async () => {
  const failing = {
    issue: () => Promise.reject(new Error('GitHub issues/1: 500')),
    milestone: () => Promise.resolve({ state: 'open' }),
  };
  await expect(buildVision(yaml, failing)).rejects.toThrow('GitHub issues/1: 500');
});

test('an invalid file fails before any fetch', async () => {
  const never = {
    issue: () => Promise.reject(new Error('fetched')),
    milestone: () => Promise.resolve({ state: 'open' }),
  };
  await expect(buildVision(yaml.replace('initiative: b', 'initiative: zzz'), never)).rejects.toThrow(
    'unknown initiative zzz',
  );
});
