import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
console.log(await page.evaluate(() => {
  const el = document.querySelector('section');
  const style = getComputedStyle(el);
  return {
    cls: el.className,
    display: style.display,
    anim: style.animationName,
    parentDisplay: getComputedStyle(el.parentElement).display,
    htmlClass: document.documentElement.className,
    bodyClass: document.body.className,
  };
}));
await browser.close();
