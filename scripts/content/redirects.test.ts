import { expect, test } from 'bun:test';
import { redirectsFor } from './redirects';

const versions = [
  { minor: 'v0.2', tag: 'v0.2.0', latest: true },
  { minor: 'v0.1', tag: 'v0.1.1', latest: false },
];
const index = { latest: 'quickstart', 'v0.1': 'intro' };
const routes = {
  latest: ['quickstart', 'runbooks', 'runbooks/new-app', 'releases'],
  'v0.1': ['intro', 'runbooks/old'],
};

test('sends unversioned routes to the latest pages', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/runbooks/new-app/']).toBe('/docs/latest/runbooks/new-app/');
  expect(redirects['/docs/releases/']).toBe('/docs/latest/releases/');
  expect(redirects['/docs/runbooks/old/']).toBeUndefined();
});

test('sends the latest minor by version number to the latest pages', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/v0.2/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/v0.2/runbooks/new-app/']).toBe('/docs/latest/runbooks/new-app/');
  expect(redirects['/docs/v0.2/releases/']).toBe('/docs/latest/releases/');
});

test('sends the docs index and each version index to its index page', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/latest/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/v0.1/']).toBe('/docs/v0.1/intro/');
});

test('sends a latest route that only an older minor has to the latest index', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/latest/runbooks/old/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/latest/runbooks/new-app/']).toBeUndefined();
});

test('sends renamed pages to their new route', () => {
  const redirects = redirectsFor(versions, routes, index, {
    '/docs/latest/runbooks/old-name/': '/docs/latest/runbooks/new-app/',
  });
  expect(redirects['/docs/latest/runbooks/old-name/']).toBe('/docs/latest/runbooks/new-app/');
});
