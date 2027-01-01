import { expect, test } from '@playwright/test';

test('the hero and the top of the recording are above the fold at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.hero h1')).toContainText('Your servers. Your cloud. Your rules.');
  const box = await page.getByRole('button', { name: 'Play the upgrade, 30 seconds' }).boundingBox();
  expect(box!.y).toBeLessThan(900);
});

test('the recording plays from the keyboard, and keeps its second and its pause across a theme switch', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play the upgrade' }).focus();
  await page.keyboard.press('Enter');
  const player = page.locator('.up-screen .ap-wrapper');
  await expect(player).toBeFocused();
  const elapsed = player.locator('.ap-time-elapsed');
  await expect(elapsed).toHaveText('00:02');

  await page.keyboard.press('Space');
  const pausedAt = await elapsed.textContent();
  const screen = player.locator('.ap-player');
  const dark = await screen.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.locator('[data-theme-toggle]').first().click();
  await expect(screen).not.toHaveCSS('background-color', dark);
  await page.waitForTimeout(1500);
  await expect(elapsed).toHaveText(pausedAt!);
});

test('the host picker shows what each lost host leaves, from the keyboard', async ({ page }) => {
  await page.goto('/');
  const band = page.locator('#lose-a-host');
  const shown = band.locator('.lh-results li:visible');
  await expect(shown).toHaveText([
    /observability.*API keeps working/s,
    /ci.*Goes down/s,
    /example-forgejo.*Untouched/s,
  ]);
  await expect(band.locator('.lh-foot')).toHaveText(
    /^\s*To keep the API when any one host fails, .* on three hosts\. Whether one app .* copies it\. Keep an app's data →$/,
  );

  await band.getByRole('radio', { name: /host-1/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(band.getByRole('radio', { name: /host-2/ })).toBeChecked();
  await expect(shown).toHaveText([
    /observability.*API stops/s,
    /ci.*Untouched/s,
    /example-forgejo.*API keeps working/s,
  ]);
});

test('the component example shows the command and the two lines it adds', async ({ page }) => {
  await page.goto('/');
  const band = page.locator('#add-a-component');
  await expect(band).toContainText('It changes two lines in your repository.');
  await expect(band).toContainText('$ autark8s cluster component add ci infra:cloudnative-pg');
  await expect(band.locator('.ac-file')).toHaveText([/configs\/cloudnative-pg/, /controllers\/cloudnative-pg/]);
});

test('without JavaScript the last frame is shown, and the host picker works', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/');
  await expect(page.getByRole('img', { name: /all 4 nodes are Ready on Kubernetes v1.37.4/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play the upgrade' })).toBeHidden();
  await page.getByRole('radio', { name: /host-3/ }).check();
  await expect(page.locator('.lh-results li:visible').last()).toContainText('API stops');
  await page.close();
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
