import assert from 'node:assert/strict'
import test from 'node:test'
import { isDue, nextReviewDate, nextReviewStage, todayString } from '../src/lib/spacing.js'

test('stage naik sesuai kurva lupa', () => {
  assert.equal(nextReviewStage(0), 1)
  assert.equal(nextReviewStage(1), 2)
  assert.equal(nextReviewStage(2), 3)
  assert.equal(nextReviewStage(3), 4)
  assert.equal(nextReviewStage(4), 4)
})

test('tanggal review sesuai stage', () => {
  const base = new Date(2026, 0, 10)
  assert.equal(nextReviewDate(1, base), '2026-01-11')
  assert.equal(nextReviewDate(2, base), '2026-01-13')
  assert.equal(nextReviewDate(3, base), '2026-01-17')
  assert.equal(nextReviewDate(4, base), '2026-02-09')
})

test('isDue hanya untuk completed/mastered dan tanggal lewat', () => {
  const today = new Date(2026, 0, 15)
  assert.equal(isDue({ status: 'planned', next_review_at: '2026-01-01' }, today), false)
  assert.equal(isDue({ status: 'completed', next_review_at: '2026-01-14' }, today), true)
  assert.equal(isDue({ status: 'completed', next_review_at: '2026-01-16' }, today), false)
  assert.equal(isDue({ status: 'completed' }, today), true)
  assert.equal(isDue({ status: 'mastered', next_review_at: '2026-01-01' }, today), true)
  assert.equal(todayString(new Date(2026, 0, 5)), '2026-01-05')
})