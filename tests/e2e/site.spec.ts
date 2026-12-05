import { expect, test } from '@playwright/test';

test('every page opens dark', async ({ page }) => {
  for (const path of ['/', '/docs/v0.2/quickstart/']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  }
});

test('toggle carries across pages', async ({ page }) => {
  await page.goto('/docs/v0.2/quickstart/');
  await page.locator('[data-theme-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('quickstart button reaches the latest quickstart', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Quickstart' }).first().click();
  await expect(page).toHaveURL(/\/docs\/v0\.2\/quickstart\/$/);
});
