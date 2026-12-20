import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
const r = await page.evaluate(() => {
  const login = document.querySelector('.login-box')?.parentElement;
  const landing = document.querySelector('.landing-head')?.parentElement;
  return {
    loginParentClass: login?.className,
    landingParentClass: landing?.className,
    loginIsSection: login?.tagName,
    landingIsSection: landing?.tagName,
  };
});
console.log(JSON.stringify(r));
await browser.close();
