import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { parseVision, splitName } from './schema';

const base = `
initiatives:
  - { id: a, name: From one to two, short: A, role: R, text: T, hinge: true }
items:
  - { id: i1, name: N, short: S, summary: Y, initiative: a, why: W, gives: G, costs: C, issue: 1 }
milestones:
  - { id: m1, order: 1, name: N, outcome: O, milestone: 1, items: [i1] }
drawbacks:
  - { id: d1, name: D, summary: S, eased: E, planned: P, accepted: A }
`;

const with_ = (from: string, to: string) => base.replace(from, to);

test('the real vision file is valid', () => {
  expect(() => parseVision(readFileSync('src/data/vision.yaml', 'utf8'))).not.toThrow();
});

test('splits a "From X to Y" name', () => {
  expect(splitName('From a repo you fork to a thing you install')).toEqual({
    from: 'a repo you fork',
    to: 'a thing you install',
  });
  expect(splitName('A plain name')).toBeNull();
});

test('an item naming an unknown initiative fails', () => {
  expect(() => parseVision(with_('initiative: a,', 'initiative: zzz,'))).toThrow('unknown initiative zzz');
});

test('empty gives or costs on an item fails', () => {
  expect(() => parseVision(with_('gives: G,', "gives: '',"))).toThrow('gives must be a non-empty string');
  expect(() => parseVision(with_('costs: C,', "costs: '   ',"))).toThrow('costs must be a non-empty string');
});

test('a milestone listing an unknown item fails', () => {
  expect(() => parseVision(with_('items: [i1]', 'items: [ghost]'))).toThrow('unknown item ghost');
});

test('an item cannot name both an issue and a release', () => {
  expect(() => parseVision(with_('issue: 1', 'issue: 1, release: v0.0.1'))).toThrow('both an issue and a release');
});

test('an item with neither an issue nor a release is allowed', () => {
  expect(() => parseVision(with_(', issue: 1', ''))).not.toThrow();
});

test('a release must be a vX.Y.Z tag', () => {
  expect(() => parseVision(with_('issue: 1', 'release: 0.1'))).toThrow('not a vX.Y.Z tag');
});

test('a milestone needs exactly one of milestone or release', () => {
  expect(() => parseVision(with_('milestone: 1,', ''))).toThrow('exactly one of milestone or release');
  expect(() => parseVision(with_('milestone: 1,', 'milestone: 1, release: v0.0.1,'))).toThrow(
    'exactly one of milestone or release',
  );
});

test('exactly one initiative is the hinge', () => {
  expect(() => parseVision(with_(', hinge: true', ''))).toThrow('exactly one initiative must be the hinge');
});

test('drawbacks require unique ids and non-empty fields', () => {
  expect(() =>
    parseVision(with_('  - { id: d1, name: D, summary: S, eased: E, planned: P, accepted: A }', '  []')),
  ).toThrow('drawbacks must not be empty');
  expect(() =>
    parseVision(
      with_(
        '  - { id: d1, name: D, summary: S, eased: E, planned: P, accepted: A }',
        '  - { id: d1, name: D, summary: S, eased: E, planned: P, accepted: A }\n  - { id: d1, name: D2, summary: S, eased: E, planned: P, accepted: A }',
      ),
    ),
  ).toThrow('duplicate drawback id: d1');
  expect(() => parseVision(with_('accepted: A', "accepted: ''"))).toThrow(
    'drawback d1: accepted must be a non-empty string',
  );
});

test('all problems are reported together', () => {
  const broken = with_('initiative: a,', 'initiative: zzz,').replace('items: [i1]', 'items: [ghost]');
  expect(() => parseVision(broken)).toThrow(/zzz[\s\S]*ghost/);
});
