import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

process.loadEnvFile('.env');

const BASE = process.env.BASE_URL || 'http://localhost:5199/';
const email = (process.env.E2E_TEST_EMAIL ?? '').trim();
const password = (process.env.E2E_TEST_PASSWORD ?? '').trim();
const results = [];
const check = (name, cond, extra = '') => {
  results.push({ name, ok: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ` | ${extra}` : ''}`);
};

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text());
});

if (!email || !password) {
  console.log('STOP: E2E_TEST_EMAIL / E2E_TEST_PASSWORD belum diisi');
  await browser.close();
  process.exit(1);
}

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Masuk', exact: true }).click();
await page.waitForTimeout(600);
await page.fill('#email', email);
await page.fill('#password', password);
await page.locator('#login-form').getByRole('button', { name: 'Masuk' }).click();
await page.waitForSelector('.ld-board', { timeout: 15000 });
await page.waitForTimeout(800);
check('login ke dashboard via akun uji', (await page.locator('main').getAttribute('data-view')) === 'dashboard');

const itemName = `E2E Phase5 ${Date.now()}`;
await page.getByPlaceholder('Nama materi').fill(itemName);
await page.locator('.ld-add button[type="submit"]').click()
await page.waitForTimeout(2500)
const card = page.locator('article').filter({ hasText: itemName })
check('materi muncul di kolom Planned', (await card.count()) === 1)

const theme = await page.evaluate(() => {
  const css = (sel, prop) => {
    const el = document.querySelector(sel)
    return el ? getComputedStyle(el)[prop] : null
  }
  return {
    h1: css('.ld-head h1', 'color'),
    colH2: css('.ld-col h2', 'color'),
    logout: css('.ld-head .btn-ghost', 'backgroundColor'),
    badge: css('.ld-count', 'backgroundColor'),
  }
})
check('judul terang', theme.h1 === 'rgb(248, 250, 252)')
check('label kolom terang', theme.colH2 === 'rgb(248, 250, 252)')
check('tombol Keluar gelap', theme.logout === 'rgb(24, 27, 35)')
check('badge angka kontras', theme.badge === 'rgb(229, 229, 234)')

await page.keyboard.press('Control+k')
await page.waitForSelector('.cmd-panel')
await page.locator('.cmd-search input').fill(itemName)
await page.keyboard.press('Enter')
await page.waitForTimeout(600)
check('palette membuka materi', (await page.locator('.cmd-palette').count()) === 0 && (await page.locator('.ld-drawer-panel').isVisible().catch(() => false)))
await page.locator('.ld-drawer-panel button', { hasText: 'Tutup' }).click().catch(() => {})

await page.getByRole('button', { name: 'Mastery & Retro', exact: true }).click();
await page.waitForTimeout(600);
const statsUi = await page.evaluate(() => {
  const modeSelect = document.querySelectorAll('.ld-focus select')[0]
  return {
    timer: document.querySelector('.ld-timer')?.textContent,
    modes: modeSelect ? [...modeSelect.options].map((option) => option.text) : [],
    heat: document.querySelectorAll('.ld-heat').length,
    cats: document.querySelectorAll('.ld-cat-row').length,
    levels: document.querySelectorAll('.ld-level-grid p').length,
  }
})
check('timer 25 menit', statsUi.timer === '25:00')
check('mode 25/5', statsUi.modes.includes('Fokus 25 menit') && statsUi.modes.includes('Istirahat 5 menit'))
check('heatmap 14 hari', statsUi.heat === 14)
check('bar per kategori', statsUi.cats === 4)
check('level penguasaan', statsUi.levels === 4)
await page.getByLabel('Catat ke materi').selectOption(itemName);
await page.getByRole('button', { name: 'Start' }).click();
await page.waitForTimeout(61000);
await page.getByRole('button', { name: /Stop & simpan/ }).click()
await page.waitForFunction(
  () => document.querySelector('.ld-ok')?.textContent?.includes('menit fokus dicatat'),
  { timeout: 6000 }
).catch(() => {})
check('fokus 1 menit tercatat', (await page.locator('.ld-ok').textContent()).includes('menit fokus dicatat'))

await page.getByRole('button', { name: 'Overview & Board', exact: true }).click();
await page.waitForTimeout(600);
await card.getByRole('button', { name: 'Mulai' }).click();
await card.getByRole('button', { name: 'Selesai' }).click();
await page.waitForTimeout(600);
check('materi berpindah ke Selesai', (await page.locator('article').filter({ hasText: itemName }).count()) === 1);

const itemCard = page.locator('article').filter({ hasText: itemName })
await itemCard.getByRole('button', { name: 'Detail' }).click()
await page.waitForSelector('.ld-drawer-panel')
check('drawer terbuka', true)
await page.locator('.ld-drawer-panel textarea').fill('catatan E2E Fase 3')
await page.locator('.ld-drawer-panel button[type="submit"]').click()
await page.waitForFunction(() => !document.querySelector('.ld-drawer-panel'), null, { timeout: 5000 }).catch(() => {})
check('drawer tertutup', !(await page.locator('.ld-drawer-panel').isVisible().catch(() => false)))
await page.locator('article').filter({ hasText: itemName }).getByRole('button', { name: 'Detail' }).click()
await page.waitForSelector('.ld-drawer-panel')
check('catatan tersimpan', (await page.locator('.ld-drawer-panel textarea').inputValue()).includes('catatan E2E Fase 3'))
await page.locator('.ld-drawer-panel button', { hasText: 'Tutup' }).click()

await page.getByRole('button', { name: 'Review Queue', exact: true }).click();
await page.waitForTimeout(600);
check('materi muncul di Review Queue', (await page.locator('.ld-row').allTextContents().then((l) => l.some((t) => t.includes(itemName))).catch(() => false)));

await page.getByRole('button', { name: 'Knowledge Vault', exact: true }).click();
await page.waitForSelector('.ld-vault-grid', { timeout: 10000 });
await page.getByLabel('Judul').fill('E2E Vault error log');
await page.getByLabel('Solusi/kode').fill('cek policy RLS dan user_id');
await page.getByPlaceholder('rls, supabase, index').fill('rls, supabase');
await page.getByRole('button', { name: 'Simpan vault' }).click();
await page.waitForTimeout(1200);
check('entri vault tersimpan', (await page.locator('.ld-vault-grid .ld-row').allTextContents().then((l) => l.some((t) => t.includes('E2E Vault error log'))).catch(() => false)))
check('bagian Project Lab', (await page.locator('.ld-lab').count()) === 1)

await page.getByRole('button', { name: 'Mastery & Retro', exact: true }).click()
await page.waitForTimeout(600)
const downloadPromise = page.waitForEvent('download')
await page.getByRole('button', { name: /Unduh JSON/ }).click()
const download = await downloadPromise
const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
check(
  'backup mengekspor items/vault/retros',
  Array.isArray(backup.items) && Array.isArray(backup.vault) && Array.isArray(backup.retros) &&
    backup.items.some((item) => item.title === itemName) &&
    backup.vault.some((entry) => entry.title === 'E2E Vault error log')
)

const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
check('desktop tanpa horizontal scroll', !overflowDesktop);

await page.setViewportSize({ width: 390, height: 844 });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('.ld', { timeout: 15000 });
const mobileTheme = await page.evaluate(() => {
  const css = (sel, prop) => {
    const el = document.querySelector(sel)
    return el ? getComputedStyle(el)[prop] : null
  }
  return {
    h1: css('.ld-head h1', 'color'),
    colH2: css('.ld-col h2', 'color'),
    logout: css('.ld-head .btn-ghost', 'backgroundColor'),
  }
})
check('mobile judul terang', mobileTheme.h1 === 'rgb(248, 250, 252)')
check('mobile label kolom terang', mobileTheme.colH2 === 'rgb(248, 250, 252)')
check('mobile Keluar gelap', mobileTheme.logout === 'rgb(24, 27, 35)')
await page.keyboard.press('Control+k')
check('mobile palette terbuka', (await page.locator('.cmd-panel').count()) === 1)
await page.keyboard.press('Escape')
await page.getByRole('button', { name: 'Review', exact: true }).click();
await page.waitForTimeout(800);
check('mobile: materi di Review Queue', (await page.locator('.ld-row').allTextContents().then((l) => l.some((t) => t.includes(itemName))).catch(() => false)));
await page.getByRole('button', { name: 'Vault', exact: true }).click();
await page.waitForTimeout(800);
check('mobile: entri vault tersimpan', (await page.locator('.ld-vault-grid .ld-row').allTextContents().then((l) => l.some((t) => t.includes('E2E Vault error log'))).catch(() => false)));
check('mobile tanpa horizontal scroll', !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));

await page.getByRole('button', { name: 'Board', exact: true }).click()
await page.waitForTimeout(500)
const mobileCard = page.locator('article').filter({ hasText: itemName })
if (await mobileCard.count()) {
  page.once('dialog', (dialog) => dialog.accept())
  await mobileCard.getByRole('button', { name: 'Detail' }).click()
  await page.waitForSelector('.ld-drawer-panel')
  await page.getByRole('button', { name: 'Hapus permanen' }).click()
  await page.waitForFunction(
    (title) => ![...document.querySelectorAll('article')].some((card) => card.textContent.includes(title)),
    itemName,
    { timeout: 5000 }
  ).catch(() => {})
  check('item terhapus permanen', (await page.locator('article').filter({ hasText: itemName }).count()) === 0)
}

check('no console/page errors', errors.length === 0, errors.join(' | ').slice(0, 300));

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);