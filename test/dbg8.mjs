import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.evaluate(() => {
  const orig = Element.prototype.focus;
  Element.prototype.focus = function (...args) {
    console.log('FOCUS CALL on', this?.id || this?.tagName);
    return orig.apply(this, args);
  };
});
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1500);
console.log('active:', await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName));
await browser.close();
