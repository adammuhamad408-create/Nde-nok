import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
const before = await page.evaluate(() => ({
  all: [...document.querySelectorAll('main > *')].map(e => e.className),
  count: document.querySelectorAll('main > *').length,
}));
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
const after = await page.evaluate(() => ({
  all: [...document.querySelectorAll('main > *')].map(e => e.className),
  count: document.querySelectorAll('main > *').length,
  html: document.querySelector('main').innerHTML.slice(0, 300),
}));
console.log('before:', JSON.stringify(before));
console.log('after:', JSON.stringify(after, null, 2));
await browser.close();
