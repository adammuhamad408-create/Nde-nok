import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
const info = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Masuk');
  btn?.click();
  return new Promise(res => setTimeout(() => res({
    sections: [...document.querySelectorAll('section')].map(s => s.className),
    loginTitle: !!document.getElementById('login-title'),
    activeEl: document.activeElement?.id,
    loginBox: !!document.querySelector('.login-box'),
  }), 400));
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
