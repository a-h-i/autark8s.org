import { expect, test } from 'bun:test';
import { redirectsFor } from './redirects';

const versions = [
  { minor: 'v0.2', tag: 'v0.2.0', latest: true },
  { minor: 'v0.1', tag: 'v0.1.1', latest: false },
];
const index = { latest: 'quickstart', 'v0.1': 'intro' };
const routes = {
  latest: ['quickstart', 'runbooks', 'runbooks/new-app'],
  'v0.1': ['intro', 'runbooks/old'],
};

test('sends unversioned routes to the latest pages', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/runbooks/new-app/']).toBe('/docs/latest/runbooks/new-app/');
  expect(redirects['/docs/runbooks/old/']).toBeUndefined();
});

test('sends the latest minor by version number to the latest pages', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/v0.2/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/v0.2/runbooks/new-app/']).toBe('/docs/latest/runbooks/new-app/');
});

test('sends the docs index and each version index to its index page', () => {
  const redirects = redirectsFor(versions, routes, index, {});
  expect(redirects['/docs/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/latest/']).toBe('/docs/latest/quickstart/');
  expect(redirects['/docs/v0.1/']).toBe('/docs/v0.1/intro/');
});

test('sends a latest route missing from latest to the newest older minor that has it', () => {
  const threeVersions = [
    { minor: 'v0.3', tag: 'v0.3.0', latest: true },
    { minor: 'v0.2', tag: 'v0.2.1', latest: false },
    { minor: 'v0.1', tag: 'v0.1.1', latest: false },
  ];
  const threeRoutes = {
    latest: ['quickstart', 'runbooks/new-app'],
    'v0.2': ['quickstart', 'troubleshooting/host-storage'],
    'v0.1': ['intro', 'troubleshooting/host-storage', 'runbooks/old'],
  };
  const threeIndex = { latest: 'quickstart', 'v0.2': 'quickstart', 'v0.1': 'intro' };
  const redirects = redirectsFor(threeVersions, threeRoutes, threeIndex, {});
  expect(redirects['/docs/latest/troubleshooting/host-storage/']).toBe('/docs/v0.2/troubleshooting/host-storage/');
  expect(redirects['/docs/latest/runbooks/old/']).toBe('/docs/v0.1/runbooks/old/');
  expect(redirects['/docs/latest/runbooks/new-app/']).toBeUndefined();
});

test('sends renamed pages to their new route even when an older minor had the old path', () => {
  const redirects = redirectsFor(versions, { ...routes, 'v0.1': [...routes['v0.1'], 'runbooks/old-name'] }, index, {
    '/docs/latest/runbooks/old-name/': '/docs/latest/runbooks/new-app/',
  });
  expect(redirects['/docs/latest/runbooks/old-name/']).toBe('/docs/latest/runbooks/new-app/');
});
