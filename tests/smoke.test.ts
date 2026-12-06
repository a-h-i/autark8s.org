import { expect, test } from 'bun:test';
import { THEME_KEY, themeScript } from '../src/theme';

test('theme script defaults to dark', () => {
  expect(THEME_KEY).toBe('autark8s-theme');
  expect(themeScript).toContain("t='dark'");
  expect(themeScript).toContain('autark8s-theme');
});
