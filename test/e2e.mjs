import { chromium } from 'playwright';

process.loadEnvFile('.env');

const BASE = process.env.BASE_URL || 'http://localhost:5199/';
const results = [];
const check = (name, cond, extra = '') => {
  results.push({ name, ok: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ` | ${extra}` : ''}`);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error' && !/Failed to load resource/.test(msg.text())) errors.push(msg.text());
});
page.on('pageerror', (err) => errors.push(String(err)));

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

check('landing visible, login hidden', (await page.isVisible('#hero-title')) && !(await page.isVisible('#login-title')));
check('view is landing', (await page.locator('main').getAttribute('data-view')) === 'landing');

await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(800);
check('click Masuk switches view to login', (await page.locator('main').getAttribute('data-view')) === 'login');
check('login form visible after navigation', await page.isVisible('#login-title'));

const email = page.locator('#email');
const password = page.locator('#password');
const submit = page.getByRole('button', { name: 'Masuk' });

await submit.click();
check('empty email error shown', (await email.getAttribute('aria-invalid')) === 'true');
check('empty password error shown', (await password.getAttribute('aria-invalid')) === 'true');
check('status empty before any submit to server', (await page.locator('#login-form .status').textContent()) === '');

await email.fill('not-an-email');
await password.fill('x');
await submit.click();
check('invalid format error shown', (await page.locator('#email-err').textContent()).includes('tidak valid'));

await email.fill('a@b.co');
await password.fill('');
await submit.click();
check('empty password error shown', (await page.locator('#password-err').textContent()).includes('kosong'));
check('focus moves to invalid field', (await page.evaluate(() => document.activeElement?.id)) === 'password');

await password.fill('whatever123');
check('button enabled for well-formed input', await submit.isEnabled());

await email.fill('a@b.co');
await password.fill('whatever123');
await submit.click();
await page.waitForFunction(
  () => {
    const el = document.querySelector('#login-form .status')
    if (!el) return true // form disappeared => navigated away (success)
    const t = el.textContent || ''
    return t.length > 0 && t !== 'Memasuk...'
  }
).catch(() => {});
await page.waitForTimeout(500);
const statusText = await page.locator('#login-form .status').textContent();
check('submit attempts server and shows a result', statusText.length > 0);
check('button re-enabled after attempt', await submit.isEnabled());
check(
  'server result is either success or a clear error',
  /Berhasil masuk|Email atau kata sandi salah|Gagal masuk/i.test(statusText),
  statusText
);
check('aria-invalid cleared after valid submit', (await email.getAttribute('aria-invalid')) === 'false');


// No Kembali button in slider (deliberate): verify its absence, then go back via browser-equivalent nav.
// (Landing is reachable again after sign-out / reload; here we return by re-navigating to BASE.)
check('no Kembali button in slider', (await page.getByRole('button', { name: 'Kembali' }).count()) === 0);
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
check('back returns to landing', (await page.locator('main').getAttribute('data-view')) === 'landing');

// Sign-up flow (navigation + validation only; server call may need email confirmation)
await page.getByRole('button', { name: 'Buat akun' }).click();
await page.waitForTimeout(800);
check('click Buat akun switches view to signup', (await page.locator('main').getAttribute('data-view')) === 'signup');
check('signup form visible', await page.isVisible('#signup-title'));

const sName = page.locator('#signup-name');
const sEmail = page.locator('#signup-email');
const sPassword = page.locator('#signup-password');
const sConfirm = page.locator('#signup-confirm');
const sSubmit = page.getByRole('button', { name: 'Buat akun' });

await sSubmit.click();
check('signup empty name error', (await sName.getAttribute('aria-invalid')) === 'true');
check('signup empty email error', (await sEmail.getAttribute('aria-invalid')) === 'true');
check('signup empty password error', (await sPassword.getAttribute('aria-invalid')) === 'true');

await sName.fill('E2E Tester');
await sEmail.fill('not-an-email');
await sPassword.fill('Str0ngPass!23');
await sConfirm.fill('Str0ngPass!23');
await sSubmit.click();
check('signup invalid email error', (await page.locator('#signup-email-err').textContent()).includes('tidak valid'));

await sEmail.fill(`e2e.sign.${Date.now()}@example.com`);
await sConfirm.fill('DIFFERENT_PASS!');
await sSubmit.click();
check('signup password mismatch error', (await page.locator('#signup-confirm-err').textContent()).includes('tidak cocok'));

const testEmail = (process.env.E2E_TEST_EMAIL ?? '').trim()
const testPassword = (process.env.E2E_TEST_PASSWORD ?? '').trim()
check('E2E test credentials configured', Boolean(testEmail && testPassword))

// Dashboard via existing test account: no signup, so no new auth users.
await page.locator('.form-signup').getByRole('button', { name: 'Sign In' }).click()
await page.waitForTimeout(900)
if (testEmail && testPassword) {
  await page.fill('#email', testEmail)
  await page.fill('#password', testPassword)
  await page.locator('#login-form').getByRole('button', { name: 'Masuk' }).click()
  await page
    .waitForFunction(() => document.querySelector('main')?.dataset.view === 'dashboard', null, { timeout: 10000 })
    .catch(() => {})
}
const loginStatus = await page.locator('#login-form .status').textContent().catch(() => '')
const signView = await page.locator('main').getAttribute('data-view')
check('dashboard reached via existing test account', signView === 'dashboard', `view=${signView} | ${loginStatus}`)

if (signView === 'dashboard') {
  await page.getByRole('button', { name: 'Keluar' }).click()
  await page.waitForTimeout(1200)
  check('keluar returns to landing after sign out', (await page.locator('main').getAttribute('data-view')) === 'landing')
} else {
  check('post-flow: still on a known page', ['landing', 'login', 'signup', 'dashboard'].includes(signView))
}
check('login hidden after back', !(await page.isVisible('#login-title')));

const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
check('no horizontal scroll (desktop)', !overflowDesktop);

await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole('button', { name: 'Masuk' }).click();
await page.waitForTimeout(600);
const overflowMobile = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
check('no horizontal scroll (mobile 390)', !overflowMobile);
check('login reachable on mobile', (await page.locator('main').getAttribute('data-view')) === 'login');

check('no console/page errors', errors.length === 0, errors.join(' | ').slice(0, 300));

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
