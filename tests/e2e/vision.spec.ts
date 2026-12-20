import { expect, test } from '@playwright/test';

test('the vision page shows the four initiatives', async ({ page }) => {
  await page.goto('/vision/');
  for (const name of ['Any machine', 'Sovereign', 'Trust', 'Install, not fork']) {
    await expect(page.locator('#initiatives').getByText(name, { exact: false }).first()).toBeAttached();
  }
  await expect(page.locator('.v-block')).toHaveCount(4);
});

test('an item opens to its why and links its issue', async ({ page }) => {
  await page.goto('/vision/');
  const item = page.locator('.v-item', { hasText: 'One command' });
  await item.locator('summary').click();
  await expect(item.getByText('the same help, version and completion everywhere')).toBeVisible();
  await expect(item.getByRole('link', { name: '#313' })).toHaveAttribute(
    'href',
    'https://github.com/a-h-i/autark8s/issues/313',
  );
});

test('an issue closed as completed is shipped and an open one is not', async ({ page }) => {
  await page.goto('/vision/');
  await expect(page.locator('.v-item', { hasText: 'Multi-host and dry runs' }).locator('.v-badge')).toHaveText(
    'shipped',
  );
  await expect(page.locator('.v-item', { hasText: 'CLI' }).first().locator('.v-badge')).toHaveText('shipped');
  await expect(page.locator('.v-item', { hasText: 'Desktop app' }).locator('.v-badge')).toHaveCount(0);
});

test('the nav links to the vision page', async ({ page }) => {
  await page.goto('/');
  await page.locator('.sn-links').getByRole('link', { name: 'Vision' }).click();
  await expect(page).toHaveURL(/\/vision\/$/);
  await expect(page.locator('.sn-links a[aria-current="page"]')).toHaveText('Vision');
});

test('the grid scrolls inside its wrapper at a phone width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/vision/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  const scroll = page.locator('.v-scroll');
  expect(await scroll.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});
