import { expect, test } from '@playwright/test';

test('the support page lists the tiers and links the sponsors listing', async ({ page }) => {
  await page.goto('/support/');
  await expect(page.locator('.s-tier')).toHaveCount(4);
  await expect(page.getByRole('link', { name: 'Sponsor on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/sponsors/amarelo-performativo',
  );
});

test('the support page states the hardware need', async ({ page }) => {
  await page.goto('/support/');
  await expect(page.locator('#hardware .s-table tbody tr')).toHaveCount(2);
  await expect(page.locator('#hardware').getByText('x86-64-v3')).toBeVisible();
});

test('the nav links to the support page', async ({ page }) => {
  await page.goto('/');
  await page.locator('.sn-links').getByRole('link', { name: 'Support' }).click();
  await expect(page).toHaveURL(/\/support\/$/);
  await expect(page.locator('.sn-links a[aria-current="page"]')).toHaveText('Support');
});

test('the support page does not overflow at a phone width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/support/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
