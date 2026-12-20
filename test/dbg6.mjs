import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(1500);
const r = await page.evaluate(() => {
  const el = document.getElementById('email');
  const prev = document.activeElement;
  el.focus();
  return {
    afterManualFocus: document.activeElement?.id,
    wasAlreadyActive: prev?.id,
  };
});
console.log(JSON.stringify(r));
await browser.close();
