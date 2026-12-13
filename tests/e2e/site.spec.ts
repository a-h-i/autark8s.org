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
