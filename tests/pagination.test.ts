import { expect, test } from 'bun:test';
import { inSection } from '../src/pagination';

const link = (href: string) => ({ href, label: 'x' });

test('a link to another page of the same version stays', () => {
  expect(inSection('/docs/v0.1/runbooks/new-app/', link('/docs/v0.1/quickstart/'))?.href).toBe('/docs/v0.1/quickstart/');
  expect(inSection('/docs/latest/quickstart/', link('/docs/latest/runbooks/new-app/'))?.href).toBe('/docs/latest/runbooks/new-app/');
});

test('a link to another version is dropped', () => {
  expect(inSection('/docs/v0.1/quickstart/', link('/docs/v0.0/troubleshooting/x/'))).toBeUndefined();
  expect(inSection('/docs/latest/quickstart/', link('/docs/v0.1/quickstart/'))).toBeUndefined();
});

test('the release notes do not link back to a documentation page', () => {
  expect(inSection('/docs/latest/releases/', link('/docs/latest/troubleshooting/pod-cant-reach/'))).toBeUndefined();
  expect(inSection('/docs/v0.1/releases/v0-1-2/', link('/docs/v0.1/troubleshooting/pod-cant-reach/'))).toBeUndefined();
});

test('the last documentation page does not link on to the release notes', () => {
  expect(inSection('/docs/latest/troubleshooting/pod-cant-reach/', link('/docs/latest/releases/'))).toBeUndefined();
});

test('the release notes of one version link to each other', () => {
  expect(inSection('/docs/latest/releases/', link('/docs/latest/releases/v0-1-2/'))?.href).toBe('/docs/latest/releases/v0-1-2/');
  expect(inSection('/docs/v0.1/releases/v0-1-2/', link('/docs/v0.1/releases/'))?.href).toBe('/docs/v0.1/releases/');
});

test('a page named like the release notes elsewhere is documentation', () => {
  expect(inSection('/docs/latest/contributing/releases/', link('/docs/latest/quickstart/'))?.href).toBe('/docs/latest/quickstart/');
});

test('no link stays no link', () => {
  expect(inSection('/docs/latest/quickstart/', undefined)).toBeUndefined();
});
