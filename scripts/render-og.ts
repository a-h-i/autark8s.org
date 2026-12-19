import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(import.meta.dir, '..');
const htmlUrl = pathToFileURL(resolve(root, 'scripts/og-card.html')).href;
const outPath = resolve(root, 'public/og-image.png');

const systemChrome = '/usr/bin/google-chrome';
const browser = await chromium.launch(existsSync(systemChrome) ? { executablePath: systemChrome } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(htmlUrl, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: outPath, clip: { x: 0, y: 0, width: 1200, height: 630 } });
} finally {
  await browser.close();
}
console.log(`wrote ${outPath}`);
