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
  const robotsText = await robots.text();
  expect(robotsText).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes');
  expect(robotsText).toContain('Sitemap: https://autark8s.org/sitemap-index.xml');

  const sitemap = await request.get('/sitemap-index.xml');
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain('/sitemap-0.xml');

  const urlsXml = await request.get('/sitemap-0.xml');
  expect(urlsXml.ok()).toBeTruthy();
  const locs = [...(await urlsXml.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(locs).toEqual(
    expect.arrayContaining(['/', '/vision/', '/support/', '/releases/', '/docs/latest/quickstart/']),
  );
  expect(locs.filter((p) => p.startsWith('/docs/') && !p.startsWith('/docs/latest/'))).toEqual([]);
  expect(locs.filter((p) => p.startsWith('/404'))).toEqual([]);

  await page.goto('/docs/latest/quickstart/');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://autark8s.org/docs/latest/quickstart/',
  );

  const archived = await page.goto('/docs/v0.1/quickstart/');
  expect(archived?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);

  await page.goto('/releases/');
  await expect(page.locator('link[rel="alternate"][type="application/atom+xml"]')).toHaveAttribute(
    'href',
    'https://github.com/a-h-i/autark8s/releases.atom',
  );
});

test('wide displays keep header, body, footer, and docs shell centered and aligned', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });

  await page.goto('/');
  const navBox = await page.locator('.mk-header .sn').boundingBox();
  const wrapBox = await page.locator('main .wrap').first().boundingBox();
  const footerBox = await page.locator('.sf-grid').boundingBox();
  expect(navBox).not.toBeNull();
  expect(wrapBox).not.toBeNull();
  expect(footerBox).not.toBeNull();
  expect(navBox!.width).toBeGreaterThan(1500);
  expect(navBox!.width).toBeLessThan(2000);
  expect(Math.abs(navBox!.x - wrapBox!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(navBox!.width - wrapBox!.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(navBox!.x - footerBox!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(navBox!.width - footerBox!.width)).toBeLessThanOrEqual(2);
  expect(navBox!.x).toBeGreaterThan(250);

  await page.goto('/docs/latest/quickstart/');
  const docsNav = await page.locator('.page .header .sn').boundingBox();
  const sidebar = await page.locator('.page .sidebar-pane').boundingBox();
  const mainPane = await page.locator('.page .main-pane').boundingBox();
  const toc = await page.locator('.page .right-sidebar').boundingBox();
  expect(docsNav).not.toBeNull();
  expect(sidebar).not.toBeNull();
  expect(mainPane).not.toBeNull();
  expect(toc).not.toBeNull();
  expect(sidebar!.x).toBeGreaterThan(150);
  expect(Math.abs(sidebar!.x + sidebar!.width - mainPane!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(mainPane!.x + mainPane!.width - toc!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(toc!.x + toc!.width - (docsNav!.x + docsNav!.width))).toBeLessThanOrEqual(2);
  expect(Math.abs(docsNav!.x - sidebar!.x)).toBeLessThanOrEqual(40);
  expect(toc!.width).toBeLessThan(340);
  expect(mainPane!.width).toBeGreaterThan(1200);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('no third-party requests at runtime', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const urls: string[] = [];
  page.on('request', (request) => urls.push(request.url()));

  await page.goto('/');
  await page.getByRole('button', { name: 'Play the upgrade' }).click();
  await expect(page.locator('.ap-time-elapsed')).toHaveText('00:01');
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
