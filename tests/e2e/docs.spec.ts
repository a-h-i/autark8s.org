import { expect, test } from '@playwright/test';

test('old page banner leads to latest index', async ({ page }) => {
  await page.goto('/docs/v0.1/runbooks/old/');
  await page.locator('.sl-banner a').click();
  await expect(page).toHaveURL(/\/docs\/latest\/quickstart\/$/);
});

test('picker keeps the page', async ({ page }) => {
  await page.goto('/docs/latest/runbooks/new-app/');
  await page.getByLabel('Version').selectOption({ label: 'v0.1' });
  await page.getByRole('button', { name: 'Go' }).click();
  await expect(page).toHaveURL(/\/docs\/v0\.1\/runbooks\/new-app\/$/);
});

test('picker falls back to the quickstart', async ({ page }) => {
  await page.goto('/docs/v0.1/runbooks/old/');
  await page.getByLabel('Version').selectOption({ value: '/docs/latest/quickstart/' });
  await page.getByRole('button', { name: 'Go' }).click();
  await expect(page).toHaveURL(/\/docs\/latest\/quickstart\/$/);
});

test('unversioned path reaches latest', async ({ page }) => {
  await page.goto('/docs/runbooks/new-app/');
  await expect(page).toHaveURL(/\/docs\/latest\/runbooks\/new-app\/$/);
});

test('sidebar shows one version', async ({ page }) => {
  await page.goto('/docs/v0.1/runbooks/new-app/');
  const hrefs = await page
    .locator('nav[aria-label="Main"] a, #starlight__sidebar a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(0);
  expect(hrefs.filter((href) => href?.startsWith('/docs/latest/'))).toEqual([]);
  expect(hrefs.some((href) => href?.startsWith('/docs/v0.1/'))).toBe(true);
});

test('sidebar scrolls the active page into view when opened below the fold', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 220 });
  await page.goto('/docs/latest/architecture/more/why/');
  const state = await page.locator('#starlight__sidebar').evaluate((scroller) => {
    const active = scroller.querySelector('a[aria-current="page"]');
    const box = scroller.getBoundingClientRect();
    const item = active!.getBoundingClientRect();
    return {
      scrollTop: scroller.scrollTop,
      inView: item.top >= box.top && item.bottom <= box.bottom,
      pageScrollY: window.scrollY,
    };
  });
  expect(state.scrollTop).toBeGreaterThan(0);
  expect(state.inView).toBe(true);
  expect(state.pageScrollY).toBe(0);
});

test('a collapsed section starts closed', async ({ page }) => {
  await page.goto('/docs/latest/quickstart/');
  const procedures = page.locator('#starlight__sidebar details', { hasText: 'Procedures' });
  await expect(procedures).not.toHaveAttribute('open', '');
  await expect(page.locator('#starlight__sidebar').getByRole('link', { name: 'Procedures' })).toBeHidden();
});

test('the collapsed groups around the current page open', async ({ page }) => {
  await page.goto('/docs/latest/architecture/more/why/');
  const sidebar = page.locator('#starlight__sidebar');
  await expect(sidebar.locator('details', { hasText: 'Procedures' })).not.toHaveAttribute('open', '');
  await expect(sidebar.locator('details:has(a[aria-current="page"])').first()).toHaveAttribute('open', '');
  await expect(sidebar.getByRole('link', { name: 'Why this exists' })).toBeVisible();
});

test('search stays in version', async ({ page }) => {
  await page.goto('/docs/v0.1/quickstart/');
  await page.locator('button[data-open-modal]').click();
  await page.locator('.pagefind-ui__search-input').fill('new app');
  const links = page.locator('.pagefind-ui__result-link');
  await expect(links.first()).toBeVisible();
  await expect(page.locator('.pagefind-ui__loading')).toHaveCount(0);
  await page.waitForTimeout(1000);
  const hrefs = await links.evaluateAll((els) => els.map((el) => new URL((el as HTMLAnchorElement).href).pathname));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href.startsWith('/docs/v0.1/')).toBe(true);
});

test('pagination stops at the first page of a minor', async ({ page }) => {
  await page.goto('/docs/v0.1/quickstart/');
  await expect(page.locator('.pagination-links a[rel="prev"]')).toHaveCount(0);
});

test('pagination never leaves a minor from its last page', async ({ page }) => {
  await page.goto('/docs/latest/quickstart/');
  const hrefs = await page
    .locator('#starlight__sidebar a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  await page.goto(hrefs[hrefs.length - 1]);
  const links = await page
    .locator('.pagination-links a')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')!));
  for (const href of links) expect(href.startsWith('/docs/latest/')).toBe(true);
});

test('the old releases pages send readers to the releases page and to GitHub', async ({ page }) => {
  await page.goto('/docs/latest/releases/');
  await expect(page).toHaveURL(/\/releases\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Release history.');
  const response = await page.request.get('/docs/latest/releases/v0.2.0/');
  expect(await response.text()).toContain('https://github.com/a-h-i/autark8s/releases/tag/v0.2.0');
});

test('the sidebar has no releases group', async ({ page }) => {
  await page.goto('/docs/latest/quickstart/');
  const hrefs = await page
    .locator('#starlight__sidebar a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(hrefs.some((href) => href.includes('/releases/'))).toBe(false);
});

test('the latest sidebar uses the nav labels', async ({ page }) => {
  await page.goto('/docs/latest/runbooks/new-app/');
  await expect(page.locator('#starlight__sidebar').getByRole('link', { name: 'Add an app' })).toBeVisible();
  await expect(page.locator('#starlight__sidebar a', { hasText: 'Why this exists' })).toBeAttached();
});

test('a was: route redirects to the page', async ({ page }) => {
  await page.goto('/docs/latest/runbooks/old-name/');
  await expect(page).toHaveURL(/\/docs\/latest\/runbooks\/new-app\/$/);
});

test('a web-only page renders', async ({ page }) => {
  await page.goto('/docs/latest/architecture/more/why/');
  await expect(page.getByRole('heading', { name: 'Why this exists', level: 1 })).toBeVisible();
});

test('a mermaid block renders as a diagram in the brand colours', async ({ page }) => {
  await page.goto('/docs/latest/architecture/more/why/');
  const diagram = page.locator('.mermaid-diagram svg');
  await expect(diagram).toBeVisible();
  await expect(page.locator('pre', { hasText: 'flowchart' })).toHaveCount(0);
  const refuse = diagram.locator('.node.refuse > rect');
  const stop = diagram.locator('.node.stop > rect');
  await expect(refuse).toHaveCSS('stroke', 'rgb(239, 68, 68)');
  await expect(stop).toHaveCSS('stroke', 'rgb(16, 185, 129)');
  await page.locator('[data-theme-toggle]').first().click();
  await expect(refuse).toHaveCSS('stroke', 'rgb(185, 28, 28)');
  await expect(stop).toHaveCSS('stroke', 'rgb(21, 128, 61)');
});

test('v0.1 keeps its default routes', async ({ page }) => {
  const response = await page.goto('/docs/v0.1/runbooks/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('#starlight__sidebar').getByRole('link', { name: 'Old runbook' })).toBeVisible();
});

test('the latest minor by version number reaches the latest page', async ({ page }) => {
  await page.goto('/docs/v0.2/runbooks/new-app/');
  await expect(page).toHaveURL(/\/docs\/latest\/runbooks\/new-app\/$/);
});

test('a latest page that only an older minor has reaches that older minor', async ({ page }) => {
  await page.goto('/docs/latest/runbooks/old/');
  await expect(page).toHaveURL(/\/docs\/v0\.1\/runbooks\/old\/$/);
});

test('the picker marks the latest version on a latest page', async ({ page }) => {
  await page.goto('/docs/latest/runbooks/new-app/');
  await expect(page.getByLabel('Version').locator('option:checked')).toHaveText('v0.2 (latest)');
});

test('a tab group shows one panel and switches by click and arrow keys', async ({ page }) => {
  await page.goto('/docs/latest/architecture/more/why/');
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveText(['mise', 'Release archive']);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  const layout = await page.getByRole('tablist').evaluate((list) => {
    const items = [...list.querySelectorAll('[role="tab"]')];
    const panel = list.parentElement?.querySelector('.tabs-panel');
    return {
      tops: items.map((tab) => tab.getBoundingClientRect().top),
      scrollHeight: list.scrollHeight,
      clientHeight: list.clientHeight,
      panelMarginTop: panel ? getComputedStyle(panel).marginTop : null,
    };
  });
  expect(layout.tops[1]).toBe(layout.tops[0]);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.clientHeight);
  expect(layout.panelMarginTop).toBe('0px');
  const mise = page.getByRole('tabpanel', { name: 'mise' });
  const archive = page.getByRole('tabpanel', { name: 'Release archive' });
  await expect(mise.locator('.expressive-code')).toBeVisible();
  await expect(archive).toBeHidden();
  await tabs.nth(1).click();
  await expect(archive).toBeVisible();
  await expect(mise).toBeHidden();
  await tabs.nth(1).press('ArrowLeft');
  await expect(tabs.first()).toBeFocused();
  await expect(mise).toBeVisible();
});

test('without JavaScript every tab shows under its label', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/docs/latest/architecture/more/why/');
  await expect(page.getByRole('tablist')).toBeHidden();
  await expect(page.locator('.tabs-label')).toHaveText(['mise', 'Release archive']);
  await expect(page.locator('.tabs-panel')).toHaveCount(2);
  await expect(page.locator('.tabs-panel').first()).toBeVisible();
  await expect(page.locator('.tabs-panel').last()).toBeVisible();
  await context.close();
});

test('a tab group in a list item stays inside it, with its code block rendered', async ({ page }) => {
  await page.goto('/docs/latest/runbooks/new-app/');
  const items = page.locator('ol > li');
  await expect(items).toHaveCount(2);
  await expect(items.first().locator('[data-tabs]')).toHaveCount(1);
  await expect(items.first().getByRole('tabpanel', { name: 'Homebrew' }).locator('.expressive-code')).toBeVisible();
  await expect(items.nth(1)).toContainText('autark8s init');
});

test('tables with long inline code paths wrap without crushing columns or overflowing desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/docs/latest/architecture/more/why/');

  const metrics = await page.locator('.sl-markdown-content table').evaluateAll((tables) =>
    tables.map((table) => ({
      clientWidth: table.clientWidth,
      scrollWidth: table.scrollWidth,
      columns: [...table.querySelectorAll('thead th')].map((th) => th.getBoundingClientRect().width),
      docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    })),
  );
  expect(metrics).toHaveLength(2);
  expect(metrics[0].scrollWidth).toBeLessThanOrEqual(metrics[0].clientWidth);
  expect(metrics[0].columns[0]).toBeGreaterThanOrEqual(200);
  expect(metrics[1].scrollWidth).toBeLessThanOrEqual(metrics[1].clientWidth);
  for (const width of metrics[1].columns) expect(width).toBeGreaterThanOrEqual(118);
  expect(metrics[0].docOverflow).toBe(false);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.locator('.sl-markdown-content table').evaluateAll((tables) =>
    tables.map((table) => ({
      clientWidth: table.clientWidth,
      scrollWidth: table.scrollWidth,
      columns: [...table.querySelectorAll('thead th')].map((th) => th.getBoundingClientRect().width),
      docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    })),
  );
  expect(mobile[0].scrollWidth).toBeLessThanOrEqual(mobile[0].clientWidth);
  expect(mobile[0].docOverflow).toBe(false);
  for (const width of mobile[1].columns) expect(width).toBeGreaterThanOrEqual(118);
});

test('a docs page ends with the invitation to the discussions', async ({ page }) => {
  await page.goto('/docs/latest/runbooks/new-app/');
  const link = page.locator('main footer').getByRole('link', { name: 'discussions', exact: true });
  await expect(link).toHaveAttribute('href', 'https://github.com/a-h-i/autark8s/discussions');
});
