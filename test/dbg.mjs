import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(500);
await page.locator('#email').click();
await page.locator('#password').click();
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(500);
console.log(await page.evaluate(() => ({
  active: document.activeElement?.id || document.activeElement?.tagName,
  emailInvalid: document.getElementById('email')?.getAttribute('aria-invalid'),
  err: document.getElementById('email-err')?.textContent,
})));
await browser.close();
