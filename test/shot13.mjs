import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
const r = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Masuk');
  const trace = [];
  const orig = console.log;
  btn.addEventListener('click', () => trace.push('delegated'));
  btn.click();
  return new Promise(res => setTimeout(() => res({
    trace,
    sections: [...document.querySelectorAll('section')].map(s => s.className),
    loginTitleExists: !!document.getElementById('login-title'),
  }), 800));
});
console.log(JSON.stringify(r));
await browser.close();
