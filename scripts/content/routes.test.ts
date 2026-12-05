import { test, expect } from 'bun:test';
import { routeFor } from './routes';

test.each([
  ['docs/getting-started.md', 'quickstart'],
  ['docs/runbooks/README.md', 'runbooks'],
  ['docs/runbooks/New-App.md', 'runbooks/new-app'],
  ['design/storage/README.md', 'architecture/storage'],
  ['design/layout.md', 'architecture/layout'],
  ['docs/releases/v0.1.2.md', 'releases/v0.1.2'],
  ['design/assets/cilium/LICENSE.md', null],
  ['docs/runbook-writing-guide.md', null],
  ['scripts/check', null],
])('routeFor(%s)', (p, r) => expect(routeFor(p)).toBe(r));
