import { expect, test } from 'bun:test';
import { shouldAnimate } from '../src/components/react/useAnimatedSize';

test('the first measurement never animates', () => {
  expect(shouldAnimate(null, 120, false)).toBe(false);
});

test('a size change animates', () => {
  expect(shouldAnimate(80, 200, false)).toBe(true);
});

test('a sub-pixel change does not animate', () => {
  expect(shouldAnimate(80, 80.4, false)).toBe(false);
});

test('reduced motion never animates', () => {
  expect(shouldAnimate(80, 200, true)).toBe(false);
});
