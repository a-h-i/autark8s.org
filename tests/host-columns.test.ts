import { expect, test } from 'bun:test';
import { hostColumns } from '../src/components/react/hostColumns';

test('up to three hosts share one row', () => {
  expect([1, 2, 3].map(hostColumns)).toEqual([1, 2, 3]);
});

test('more hosts split evenly into rows of at most three', () => {
  expect([4, 5, 6, 7, 9].map(hostColumns)).toEqual([2, 3, 3, 3, 3]);
});
