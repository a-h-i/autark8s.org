import { expect, test } from '@playwright/test';

test('hero shows centered manifesto and flows widget above the fold at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.hero h1')).toContainText('Your servers. Your cloud. Your rules.');
  const flows = page.locator('#flows .lf-frame');
  await expect(flows).toBeVisible();
  const box = await flows.boundingBox();
  expect(box!.y).toBeLessThan(900);
});

test('switching flow tabs and steps shows real workflow content', async ({ page }) => {
  await page.goto('/');
  const tablist = page.getByRole('tablist', { name: 'Day-two platform workflows' });
  const addApp = tablist.getByRole('tab', { name: 'Add an app' });
  const addComp = tablist.getByRole('tab', { name: 'Add a component' });

  await expect(addApp).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.lf-shiki-out')).toContainText('kubernetes/production/apps/zot/kustomization.yaml');

  await page.getByRole('button', { name: 'Next →' }).click();
  await expect(page.locator('.lf-file-list')).toContainText('kubernetes/production/apps/kustomization.yaml');
  await expect(page.locator('.lf-shiki-diff')).toContainText('+  - zot');

  await page.getByRole('button', { name: 'Next →' }).click();
  await expect(page.locator('.lf-shiki-cmd')).toContainText('git push');

  await page.getByRole('button', { name: 'Next →' }).click();
  await expect(page.locator('.lf-resource-table')).toContainText('HelmRelease');
  await expect(page.locator('.lf-resource-table')).toContainText('NetworkPolicy');

  await addApp.click();
  await addApp.focus();
  await page.keyboard.press('ArrowRight');
  await expect(addComp).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.lf-shiki-out')).toContainText('changed kubernetes/ci/controllers/kustomization.yaml');

  await addApp.click();
  await addApp.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.lf-tab[aria-selected="true"]')).toHaveText('Lose a host');
  await page.keyboard.press('Home');
  await expect(addApp).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(page.locator('.lf-tab[aria-selected="true"]')).toHaveText('Lose a host');

  await addApp.click();
  const stepRail = page.getByRole('tablist', { name: 'Workflow steps' });
  const commandStep = stepRail.getByRole('tab', { name: 'One command' });
  const repoStep = stepRail.getByRole('tab', { name: 'Your repo' });
  const clusterStep = stepRail.getByRole('tab', { name: 'The cluster' });
  await commandStep.focus();
  await page.keyboard.press('ArrowRight');
  await expect(repoStep).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(clusterStep).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await expect(commandStep).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(clusterStep).toHaveAttribute('aria-selected', 'true');

  await page.getByRole('tab', { name: 'Add an app' }).click();
  await page.getByRole('button', { name: 'Next →' }).click();
  await page.getByRole('button', { name: '← Prev' }).click();
  await expect(page.getByRole('button', { name: 'Next →' })).toBeFocused();
});

test('flows render in the light theme', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-theme-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('tab', { name: 'Add an app' }).click();
  await expect(page.locator('.lf-shiki-cmd')).toContainText('autark8s cluster component add');
  await expect(page.locator('.lf-shiki-cmd').first()).toHaveCSS('color', /rgb/);
});

test('Lose a host tab updates deterministic blast radius when clicking hosts', async ({ page }) => {
  await page.goto('/');
  const tablist = page.getByRole('tablist', { name: 'Day-two platform workflows' });
  await tablist.getByRole('tab', { name: 'Lose a host' }).click();

  await page.getByRole('button', { name: /host-1/ }).click();
  await expect(page.locator('.lf-blast-note')).toContainText('If host-1 goes down:');
  await expect(page.locator('.lf-blast-note')).toContainText('ci goes down with it');

  await page.getByRole('button', { name: /host-3/ }).click();
  await expect(page.locator('.lf-blast-note')).toContainText('If host-3 goes down:');
  await expect(page.locator('.lf-blast-note')).toContainText('observability and ci are untouched');
});

test('trade-off card, outcome cards, and mobile viewport render without overflow', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('/');
  await expect(page.locator('.contrast-card')).toContainText('Managed cloud');
  await expect(page.locator('.contrast-card')).toContainText('DIY bare metal');
  await expect(page.locator('.outcome-card')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.close();
});

test('the search link on the landing page opens the search dialog', async ({ page }) => {
  await page.goto('/');
  await page.locator('a.sn-search').click();
  await expect(page.locator('dialog[open]')).toBeVisible();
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
