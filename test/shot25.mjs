import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
console.log(await page.evaluate(() => {
  const sections = [...document.querySelectorAll('section')];
  return sections.map(s => ({
    cls: s.className,
    display: getComputedStyle(s).display,
    childCount: s.children.length,
    hasLoginBox: !!s.querySelector('.login-box'),
  }));
}));
await browser.close();
