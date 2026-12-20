import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
console.log(await page.evaluate(() => ({
  view: document.documentElement.dataset.view,
  htmlClass: document.documentElement.className,
  mainClass: document.querySelector('main').className,
  loginParentClass: document.querySelector('.login-box').parentElement.className,
  loginDisplay: getComputedStyle(document.querySelector('.login-box').parentElement).display,
})));
await browser.close();
