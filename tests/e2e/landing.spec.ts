import { expect, test } from '@playwright/test';

test('selecting a host file shows its YAML and the clusters it derives', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('treeitem', { name: 'host-1.yaml' }).click();
  await expect(page.locator('.repo-yaml')).toContainText('name: host-1');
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
