import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
console.log(await page.evaluate(() => {
  const s = document.querySelector('section');
  const main = document.querySelector('main');
  return {
    mainKids: main.children.length,
    sectionParent: s.parentElement.tagName,
    sectionIsMainKid: s.parentElement === main,
    html: main.outerHTML.slice(0, 400),
  };
}));
await browser.close();
