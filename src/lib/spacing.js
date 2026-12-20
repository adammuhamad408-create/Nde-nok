export const REVIEW_STAGES = [1, 3, 7, 30]

const pad = (n) => String(n).padStart(2, '0')

export const todayString = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const nextReviewStage = (stage = 0) => Math.min(stage + 1, REVIEW_STAGES.length)

export const nextReviewDate = (stage, from = new Date()) => {
  const idx = Math.max(0, Math.min((Number(stage) || 1) - 1, REVIEW_STAGES.length - 1))
  const d = new Date(from)
  d.setDate(d.getDate() + REVIEW_STAGES[idx])
  return todayString(d)
}

export const isDue = (item, today = new Date()) => {
  if (!item || !['completed', 'mastered'].includes(item.status)) return false
  if (!item.next_review_at) return item.status === 'completed'
  return item.next_review_at <= todayString(today)
}

export const weekStartString = (d = new Date()) => {
  const diff = (d.getDay() + 6) % 7
  const copy = new Date(d)
  copy.setDate(copy.getDate() - diff)
  copy.setHours(0, 0, 0, 0)
  return todayString(copy)
}