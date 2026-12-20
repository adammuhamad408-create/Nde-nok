import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
const before = await page.evaluate(() => ({
  hero: [...document.querySelectorAll('[id]')].map(e => e.id),
  hasPageLanding: !!document.getElementById('page-landing'),
  hasPageLogin: !!document.getElementById('page-login'),
}));
console.log('before:', JSON.stringify(before));
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
const after = await page.evaluate(() => ({
  ids: [...document.querySelectorAll('[id]')].map(e => e.id),
  sections: [...document.querySelectorAll('section')].map(s => s.className),
  loginDisplay: getComputedStyle(document.querySelector('.login-box').parentElement).display,
}));
console.log('after:', JSON.stringify(after, null, 2));
await browser.close();
