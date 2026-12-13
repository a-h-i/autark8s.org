import { expect, test } from '@playwright/test';

test('selecting a host file shows its YAML and the clusters it derives', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('treeitem', { name: 'host-1.yaml' }).click();
  await expect(page.locator('.repo-yaml')).toContainText('name: host-1');
  await expect(page.locator('.repo-yaml span[style*="--shiki-dark"]').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /host-1/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.tree-derived', { hasText: 'ci/patches/' })).toBeVisible();
});

test('the search link on the landing page opens the search dialog', async ({ page }) => {
  await page.goto('/');
  await page.locator('a.sn-search').click();
  await expect(page.locator('dialog[open]')).toBeVisible();
});

test('the legend selects a cluster by keyboard', async ({ page }) => {
  await page.goto('/');
  const ci = page.getByRole('group', { name: 'Clusters' }).getByRole('button', { name: 'ci' });
  await ci.focus();
  await page.keyboard.press('Enter');
  await expect(ci).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.repo-file-head')).toHaveText('topology/clusters/ci.yaml');
});

test('no tree note is clipped at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const clipped = await page
    .locator('.tree-note')
    .evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
  expect(clipped).toEqual([]);
});

async function finalSizes(page: import('@playwright/test').Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-animated-size]')].map((outer) => {
      const inner = outer.firstElementChild!;
      const border = outer.offsetHeight - outer.clientHeight;
      return {
        outer: Math.round(outer.getBoundingClientRect().height),
        inner: Math.round(inner.getBoundingClientRect().height + border),
        style: outer.style.height,
      };
    }),
  );
}

test('animated regions settle to their content height and release to auto', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('treeitem', { name: 'host-1.yaml' }).click();
  await page.getByRole('treeitem', { name: 'ingress.yaml' }).click();
  await expect
    .poll(async () => (await finalSizes(page)).every((r) => r.style === '' && r.outer === r.inner))
    .toBe(true);
  await page.getByRole('treeitem', { name: 'host-1.yaml' }).click();
  await expect
    .poll(async () => (await finalSizes(page)).every((r) => r.style === '' && r.outer === r.inner))
    .toBe(true);
});

test('reduced motion resizes without a transition', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('treeitem', { name: 'host-1.yaml' }).click();
  await page.evaluate(() => {
    const w = window as unknown as { transitions: number };
    w.transitions = 0;
    document.addEventListener(
      'transitionstart',
      (e) => {
        if ((e as TransitionEvent).propertyName === 'height') w.transitions++;
      },
      true,
    );
  });
  await page.getByRole('treeitem', { name: 'ingress.yaml' }).click();
  await expect(page.locator('.repo-file-head')).toHaveText('topology/vswitches/ingress.yaml');
  const sizes = await finalSizes(page);
  expect(sizes.every((r) => r.style === '' && r.outer === r.inner)).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { transitions: number }).transitions)).toBe(0);
  await page.close();
});

test('selecting ci dims what ci does not run and keeps the supporting line', async ({ page }) => {
  await page.goto('/');
  const chip = (name: string) => page.locator('.stack-chip', { hasText: name });
  await page.getByRole('treeitem', { name: 'ci.yaml' }).click();
  await expect(chip('Envoy Gateway')).toHaveAttribute('data-dim', 'true');
  await expect(chip('Cilium')).not.toHaveAttribute('data-dim', /.*/);
  await expect(chip('Your workloads')).not.toHaveAttribute('data-dim', /.*/);
  await expect(page.locator('.stack-also')).toContainText('image automation');
  await page.getByRole('treeitem', { name: 'ci.yaml' }).click();
  await expect(chip('Envoy Gateway')).not.toHaveAttribute('data-dim', /.*/);
});

test('selecting a vswitch lights only the ingress pieces', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('treeitem', { name: 'ingress.yaml' }).click();
  await expect(page.locator('.stack-chip', { hasText: 'Envoy Gateway' })).not.toHaveAttribute('data-dim', /.*/);
  await expect(page.locator('.stack-chip', { hasText: 'TopoLVM' })).toHaveAttribute('data-dim', 'true');
  await expect(page.locator('.stack-chip', { hasText: 'Talos Linux' })).toHaveAttribute('data-dim', 'true');
});

test('a host lights its clusters, the node row and the host row', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('treeitem', { name: 'host-3.yaml' }).click();
  await expect(page.locator('.stack-chip', { hasText: 'Forgejo' })).not.toHaveAttribute('data-dim', /.*/);
  await expect(page.locator('.stack-chip', { hasText: 'LGTM stack' })).toHaveAttribute('data-dim', 'true');
  await expect(page.locator('.stack-chip', { hasText: 'Talos Linux' })).not.toHaveAttribute('data-dim', /.*/);
  await expect(page.locator('.stack-chip', { hasText: 'AlmaLinux' })).not.toHaveAttribute('data-dim', /.*/);
});

test('every stack row names the tool that applies it on a phone', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('/');
  const tools = page.locator('.stack-row .stack-tool');
  await expect(tools).toHaveCount(4);
  for (const tool of await tools.all()) await expect(tool).toBeVisible();
  await expect(tools.first()).toContainText('Flux');
  await page.close();
});

test('the stack strip starts fully lit until the visitor selects something', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.stack-chip[data-dim]')).toHaveCount(0);
  await page.getByRole('treeitem', { name: 'ci.yaml' }).click();
  await expect(page.locator('.stack-chip[data-dim]').first()).toBeVisible();
});

test('four hosts lay out as two rows of two', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const tops = await page
    .locator('.hosts > .host')
    .evaluateAll((hosts) => hosts.map((h) => Math.round(h.getBoundingClientRect().top)));
  expect(tops).toHaveLength(4);
  expect(new Set(tops).size).toBe(2);
  expect(tops.filter((t) => t === tops[0])).toHaveLength(2);
});

test('the CLI terminal sits beside the hero headline on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const terminal = page.getByRole('figure', { name: /autark8s CLI/ });
  await expect(terminal).toContainText('$ autark8s init infra');
  await expect(terminal).toContainText('created topology/hosts/epyc-7502.yaml');
  await expect(terminal).toContainText('--read-hardware');
  const head = await page.locator('.hero h1').boundingBox();
  const term = await terminal.boundingBox();
  expect(term!.x).toBeGreaterThan(head!.x + head!.width);
  expect(term!.y).toBeLessThan(head!.y + head!.height);
});

test('the CLI terminal stacks below the hero buttons on a phone, without overflow', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('/');
  const buttons = await page.locator('.hero-actions').boundingBox();
  const term = await page.getByRole('figure', { name: /autark8s CLI/ }).boundingBox();
  expect(term!.y).toBeGreaterThan(buttons!.y + buttons!.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.close();
});

test('the header links go straight to the latest version, never through a redirect page', async ({ page }) => {
  await page.goto('/');
  const docs = await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Docs' })
    .getAttribute('href');
  const releases = await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Releases' })
    .getAttribute('href');
  expect(docs).toMatch(/^\/docs\/latest\/[^/]+\/$/);
  expect(releases).toBe('/releases/');
});

test('the Releases link is the current one on the releases page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Releases' }).click();
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await expect(nav.getByRole('link', { name: 'Releases' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Docs' })).not.toHaveAttribute('aria-current', 'page');
});

test('the releases page lists the published releases newest first, each linking to its GitHub release', async ({
  page,
}) => {
  await page.goto('/releases/');
  const rows = page.locator('.r-list a');
  await expect(rows.locator('.r-tag')).toHaveText(['v0.2.1', 'v0.2.0', 'v0.1.1']);
  await expect(rows.first()).toHaveAttribute('href', 'https://github.com/a-h-i/autark8s/releases/tag/v0.2.1');
  await expect(rows.first().locator('.r-badge')).toHaveText('Latest');
  await expect(rows.nth(1).locator('.r-badge')).toHaveCount(0);
  await expect(rows.first().locator('time')).toHaveText('2026-12-11');
});

test('the repository panel links to the reference project at the release it shows', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('#topology').getByRole('link', { name: /examples\/reference/ });
  await expect(link).toHaveText(/@ v\d+\.\d+\.\d+/);
  const tag = (await link.textContent())!.match(/v\d+\.\d+\.\d+/)![0];
  await expect(link).toHaveAttribute('href', `https://github.com/a-h-i/autark8s/tree/${tag}/examples/reference`);
});
