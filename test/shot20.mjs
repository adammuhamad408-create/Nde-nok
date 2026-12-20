import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1000);
console.log(await page.evaluate(() => {
  const login = [...document.querySelectorAll('section')].find(s => s.querySelector('.login-box'));
  const landing = [...document.querySelectorAll('section')].find(s => s.querySelector('.hero'));
  return {
    loginSection: login ? login.className : null,
    landingSection: landing ? landing.className : null,
    sections: [...document.querySelectorAll('section')].map(s => s.className),
  };
}));
await browser.close();
