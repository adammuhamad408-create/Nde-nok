import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
console.log(await page.evaluate(() => {
  const el = document.getElementById('login-title');
  const box = el?.closest('section');
  return {
    sectionClass: box?.className,
    display: box ? getComputedStyle(box).display : null,
    parent: box?.parentElement?.className,
    rect: box?.getBoundingClientRect().toJSON(),
  };
}));
await browser.close();
