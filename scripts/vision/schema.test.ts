import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { parseVision, splitName } from './schema';

const base = `
initiatives:
  - { id: a, name: From one to two, short: A, role: R, text: T, hinge: true }
traits:
  - { id: t1, kind: strength, today: true, name: N, short: S, text: X }
items:
  - { id: i1, name: N, short: S, summary: Y, initiative: a, why: W, issue: 1, effects: { t1: { e: more } } }
milestones:
  - { id: m1, order: 1, name: N, outcome: O, milestone: 1, items: [i1] }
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

test('an effect on an unknown trait fails', () => {
  expect(() => parseVision(with_('t1: { e: more }', 'nope: { e: more }'))).toThrow('unknown trait nope');
});

test('a milestone listing an unknown item fails', () => {
  expect(() => parseVision(with_('items: [i1]', 'items: [ghost]'))).toThrow('unknown item ghost');
});

test('an item cannot name both an issue and a release', () => {
  expect(() => parseVision(with_('issue: 1,', 'issue: 1, release: v0.0.1,'))).toThrow('both an issue and a release');
});

test('an item with neither an issue nor a release is allowed', () => {
  expect(() => parseVision(with_('issue: 1, ', ''))).not.toThrow();
});

test('a release must be a vX.Y.Z tag', () => {
  expect(() => parseVision(with_('issue: 1,', 'release: 0.1,'))).toThrow('not a vX.Y.Z tag');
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

test('all problems are reported together', () => {
  const broken = with_('initiative: a,', 'initiative: zzz,').replace('items: [i1]', 'items: [ghost]');
  expect(() => parseVision(broken)).toThrow(/zzz[\s\S]*ghost/);
});
