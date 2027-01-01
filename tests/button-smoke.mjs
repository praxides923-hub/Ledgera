import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.locator('#app .home-hero').waitFor({ state: 'visible' });
  assert.match(await page.title(), /Ledgera/i);
  await page.locator('button[onclick*="client.html"]').waitFor({ state: 'visible' });
  await page.locator('button[onclick*="owner-workspace.html"]').waitFor({ state: 'visible' });
  await page.goto('http://127.0.0.1:4173/client.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#authScreen').waitFor({ state: 'visible' });
  await page.locator('#authTitle').waitFor({ state: 'visible' });
  await page.locator('#googleBtn').waitFor({ state: 'visible' });
  await page.goto('http://127.0.0.1:4173/owner-workspace.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#auth').waitFor({ state: 'visible' });
  await page.locator('#login').waitFor({ state: 'visible' });
  await page.locator('#googleLogin').waitFor({ state: 'visible' });
  await page.locator('a[href="./client.html"]').waitFor({ state: 'visible' });
  assert.deepEqual(errors, [], 'Browser JavaScript errors');
  console.log('Passed: homepage portal shortcuts, client auth UI, owner email and Google auth UI.');
} finally { await browser.close(); }
