import { expect, test } from '@playwright/test';

test('every page opens dark', async ({ page }) => {
  for (const path of ['/', '/docs/latest/quickstart/']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  }
});

test('toggle carries across pages', async ({ page }) => {
  await page.goto('/docs/latest/quickstart/');
  await page.locator('[data-theme-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('quickstart button reaches the latest quickstart', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('.hero-actions').getByRole('link', { name: 'Quickstart' });
  await expect(button).toHaveAttribute('href', '/docs/latest/quickstart/');
  await button.click();
  await expect(page).toHaveURL(/\/docs\/latest\/quickstart\/$/);
});

test('marketing and docs pages expose SEO and social metadata', async ({ page }) => {
  for (const path of ['/', '/docs/latest/quickstart/']) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /https:\/\/autark8s\.org\//);
    await expect(page.locator('link[rel="sitemap"]')).toHaveAttribute('href', '/sitemap-index.xml');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      'https://autark8s.org/og-image.png',
    );
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  }
});

test('404, robots, sitemap, and releases feed are published', async ({ page, request }) => {
  const missing = await page.goto('/does-not-exist/');
  expect(missing?.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Quickstart docs' })).toHaveAttribute('href', '/docs/latest/quickstart/');

  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain('Sitemap: https://autark8s.org/sitemap-index.xml');

  const sitemap = await request.get('/sitemap-index.xml');
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain('/sitemap-0.xml');

  await page.goto('/releases/');
  await expect(page.locator('link[rel="alternate"][type="application/atom+xml"]')).toHaveAttribute(
    'href',
    'https://github.com/a-h-i/autark8s/releases.atom',
  );
});

test('no third-party requests at runtime', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const urls: string[] = [];
  page.on('request', (request) => urls.push(request.url()));

  await page.goto('/');
  await page.getByRole('group', { name: 'Clusters' }).getByRole('button', { name: 'ci' }).click();
  await page.goto('/docs/v0.1/quickstart/');
  await page.locator('button[data-open-modal]').click();
  await page.locator('.pagefind-ui__search-input').fill('new app');
  await expect(page.locator('.pagefind-ui__result-link').first()).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect(urls.length).toBeGreaterThan(0);
  const foreign = urls.filter(
    (url) => !url.startsWith('data:') && !url.startsWith('blob:') && new URL(url).origin !== origin,
  );
  expect(foreign).toEqual([]);
});
