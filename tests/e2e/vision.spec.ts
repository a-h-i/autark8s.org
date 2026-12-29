import { expect, test } from '@playwright/test';

test('the vision page orders milestones, trade-offs and initiatives without the old grid', async ({ page }) => {
  await page.goto('/vision/');
  await expect(page.locator('#grid')).toHaveCount(0);

  const sectionIds = await page.locator('main > section[id]').evaluateAll((els) => els.map((el) => el.id));
  expect(sectionIds).toEqual(['milestones', 'hard-today', 'initiatives']);

  for (const name of ['Any machine', 'Sovereign', 'Trust', 'Install, not fork']) {
    await expect(page.locator('#initiatives').getByText(name, { exact: false }).first()).toBeAttached();
  }
  await expect(page.locator('.v-block')).toHaveCount(4);
  await expect(page.locator('.v-drawback')).toHaveCount(4);
  await expect(page.locator('#hard-today')).toContainText('What is hard today, and what changes it.');
});

test('an item opens to its why, gives, costs and issue link', async ({ page }) => {
  await page.goto('/vision/');

  const ceph = page.locator('.v-item', { hasText: 'Replicated storage with Ceph' });
  await ceph.locator('summary').click();
  await expect(ceph.getByText('Why.')).toBeVisible();
  await expect(ceph.getByText('Gives.')).toBeVisible();
  await expect(ceph.getByText('Costs.')).toBeVisible();
  await expect(ceph.getByRole('link', { name: '#137' })).toHaveAttribute(
    'href',
    'https://github.com/a-h-i/autark8s/issues/137',
  );

  const oneCommand = page.locator('.v-item', { hasText: 'One command for hosts and clusters' });
  await oneCommand.locator('summary').click();
  await expect(oneCommand.getByText('the same help, version and completion everywhere')).toBeVisible();
  await expect(oneCommand.getByText('Costs.')).toHaveCount(0);
  await expect(oneCommand.getByRole('link', { name: '#313' })).toHaveAttribute(
    'href',
    'https://github.com/a-h-i/autark8s/issues/313',
  );
});

test('an issue closed as completed is marked shipped and an open one is marked planned', async ({ page }) => {
  await page.goto('/vision/');
  await expect(
    page.locator('.v-item', { hasText: 'Multi-host runs and dry runs everywhere' }).locator('.v-badge'),
  ).toHaveText('shipped');
  await expect(page.locator('.v-item', { hasText: 'Project init and update CLI' }).locator('.v-badge')).toHaveText(
    'shipped',
  );
  await expect(
    page.locator('.v-item', { hasText: 'Kubernetes and Talos upgrades from the CLI' }).locator('.v-badge'),
  ).toHaveText('planned');
  await expect(page.locator('.v-item', { hasText: 'Desktop app' }).locator('.v-badge')).toHaveText('planned');
});

test('the nav links to the vision page', async ({ page }) => {
  await page.goto('/');
  await page.locator('.sn-links').getByRole('link', { name: 'Vision' }).click();
  await expect(page).toHaveURL(/\/vision\/$/);
  await expect(page.locator('.sn-links a[aria-current="page"]')).toHaveText('Vision');
});

test('the vision page fits at a phone width without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/vision/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
