import { expect, test } from 'bun:test';
import { redirectsFor } from './redirects';

const versions = [
  { minor: 'v0.2', tag: 'v0.2.0', latest: true },
  { minor: 'v0.1', tag: 'v0.1.1', latest: false },
];
const index = { 'v0.2': 'quickstart', 'v0.1': 'intro' };
const routes = {
  'v0.2': ['quickstart', 'runbooks', 'runbooks/new-app', 'releases'],
  'v0.1': ['intro', 'runbooks/old'],
};

test('sends unversioned routes to the latest minor', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/runbooks/new-app/']).toBe('/docs/v0.2/runbooks/new-app/');
  expect(redirects['/docs/releases/']).toBe('/docs/v0.2/releases/');
  expect(redirects['/docs/runbooks/old/']).toBeUndefined();
});

test("sends the docs index and each minor index to its index page", () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/']).toBe('/docs/v0.2/quickstart/');
  expect(redirects['/docs/v0.2/']).toBe('/docs/v0.2/quickstart/');
  expect(redirects['/docs/v0.1/']).toBe('/docs/v0.1/intro/');
});

test('sends renamed pages to their new route in the same minor', () => {
  const redirects = redirectsFor(versions, routes, index, { '/docs/v0.2/runbooks/old-name/': '/docs/v0.2/runbooks/new-app/' });
  expect(redirects['/docs/v0.2/runbooks/old-name/']).toBe('/docs/v0.2/runbooks/new-app/');
});

test('sends latest routes and the latest index to the latest minor', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/latest/']).toBe('/docs/v0.2/quickstart/');
  expect(redirects['/docs/latest/runbooks/new-app/']).toBe('/docs/v0.2/runbooks/new-app/');
  expect(redirects['/docs/latest/releases/']).toBe('/docs/v0.2/releases/');
  expect(redirects['/docs/latest/runbooks/old/']).toBeUndefined();
});
