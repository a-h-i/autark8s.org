import { expect, test } from 'bun:test';
import { themes } from './tokens';

const LIGHT = "[data-theme='light'] { --bg: #fff; }";

test('light carries its own values and the ones it shares with dark', () => {
  const css = `:root { color-scheme: dark; --bg: #000; --space-1: 0.25rem; } ${LIGHT}`;
  expect(themes(css)).toEqual({
    dark: { bg: '#000', 'space-1': '0.25rem' },
    light: { bg: '#fff', 'space-1': '0.25rem' },
  });
});

test('keeps a value as written, on one line, without comments', () => {
  const css = `/* a; b */ :root { --bg: rgba(1, 2, 3, 0.1); /* c: d; */ --ring:\n  0 0 0 2px var(--bg),\n  0 0 0 4px red; } ${LIGHT}`;
  expect(themes(css).dark).toEqual({ bg: 'rgba(1, 2, 3, 0.1)', ring: '0 0 0 2px var(--bg), 0 0 0 4px red' });
});

test('refuses a file whose tokens it would lose', () => {
  expect(() => themes(':root { --bg: #000; }')).toThrow('exactly the blocks');
  expect(() => themes(`:root { --bg: #000; } ${LIGHT} .print { --bg: #fff; }`)).toThrow('exactly the blocks');
  expect(() => themes(`:root { --bg: #000; } @media print { :root { --bg: #fff; } } ${LIGHT}`)).toThrow();
  expect(() => themes(`:root { --bg: #000; } :root { --a: 1; } ${LIGHT}`)).toThrow('two :root blocks');
});

test('refuses a token only the light theme sets', () => {
  expect(() => themes(`:root { --text: #000; } ${LIGHT}`)).toThrow('bg');
});
