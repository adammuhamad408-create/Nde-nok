import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
const n = await page.evaluate(() => document.querySelector('#root')?.children.length);
console.log('root children:', n);
console.log('root html tail:', (await page.evaluate(() => document.querySelector('#root').innerHTML)).slice(-600));
await browser.close();
