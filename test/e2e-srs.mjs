import { chromium } from 'playwright'
import { createClient } from '@supabase/supabase-js'

process.loadEnvFile('.env')

const URL = process.env.VITE_SUPABASE_URL
const KEY = process.env.VITE_SUPABASE_ANON_KEY
const email = (process.env.E2E_TEST_EMAIL ?? '').trim()
const password = (process.env.E2E_TEST_PASSWORD ?? '').trim()

const results = []
const check = (name, ok) => {
  results.push(!!ok)
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}`)
}

const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

if (!URL || !KEY || !email || !password) {
  console.log('STOP: env Supabase/E2E belum lengkap')
  process.exit(1)
}

const supabase = createClient(URL, KEY)
const { data: auth, error: authError } = await supabase.auth.signInWithPassword({ email, password })
if (authError || !auth.user) {
  console.log('STOP: gagal login akun uji', authError?.message)
  process.exit(1)
}

const title = `E2E SRS ${Date.now()}`
const { data: item, error: insertError } = await supabase
  .from('learning_items')
  .insert({
    user_id: auth.user.id,
    title,
    category: 'Web Dev',
    status: 'completed',
    mastery_level: 'beginner',
    priority: 2,
    review_stage: 2,
    next_review_at: localToday(),
    total_focus_minutes: 0,
  })
  .select()
  .single()

if (insertError || !item) {
  console.log('STOP: gagal seed item SRS', insertError?.message)
  process.exit(1)
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))

try {
  await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.waitForTimeout(400)
  await page.fill('#email', email)
  await page.fill('#password', password)
  await page.locator('#login-form').getByRole('button', { name: 'Masuk' }).click()
  await page.waitForSelector('.ld-board', { timeout: 15000 })
  await page.waitForTimeout(800)

  await page.getByRole('button', { name: 'Review Queue', exact: true }).click()
  await page.waitForTimeout(600)
  const row = page.locator('.ld-row').filter({ hasText: title })
  await row.waitFor({ timeout: 8000 }).catch(() => {})
  check('item due muncul di Review Queue', (await row.count()) === 1)

  if (await row.count()) {
    await row.getByRole('button', { name: 'Ingat', exact: true }).click()
    await page.waitForTimeout(1600)
    const stillThere = await page
      .locator('.ld-row')
      .allTextContents()
      .then((lines) => lines.some((line) => line.includes(title)))
      .catch(() => false)
    check('Ingat memindahkan item dari queue', !stillThere)
  }

  await supabase
    .from('learning_items')
    .update({ status: 'completed', review_stage: 2, next_review_at: localToday() })
    .eq('id', item.id)

  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('.ld-board', { timeout: 15000 })
  await page.getByRole('button', { name: 'Review Queue', exact: true }).click()
  await page.waitForTimeout(600)
  const resetRow = page.locator('.ld-row').filter({ hasText: title })
  await resetRow.waitFor({ timeout: 8000 }).catch(() => {})
  check('item kembali due untuk Ulangi', (await resetRow.count()) === 1)

  if (await resetRow.count()) {
    await resetRow.getByRole('button', { name: 'Ulangi', exact: true }).click()
    await page.waitForTimeout(1600)
    const stillThere = await page
      .locator('.ld-row')
      .allTextContents()
      .then((lines) => lines.some((line) => line.includes(title)))
      .catch(() => false)
    check('Ulangi mengeluarkan item dari queue', !stillThere)
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForSelector('.ld-board', { timeout: 15000 })
    await page.waitForTimeout(800)
    const card = page.locator('article').filter({ hasText: title })
    const canFinish = await card.getByRole('button', { name: 'Selesai' }).count()
    check('Ulangi memindahkan item ke papan', canFinish === 1)
  }

  check('tidak ada page error', errors.length === 0)
} finally {
  await supabase.from('learning_items').delete().eq('id', item.id)
  await browser.close()
}

const failed = results.filter((ok) => !ok).length
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)