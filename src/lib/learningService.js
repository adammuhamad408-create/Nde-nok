import { supabase } from './supabase.js'
import { nextReviewDate, nextReviewStage, todayString, weekStartString } from './spacing.js'

async function userId() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesi login habis. Masuk lagi.')
  return user.id
}

export async function listItems() {
  const { data, error } = await supabase
    .from('learning_items')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createItem({ title, category, priority, targetDate }) {
  const { data, error } = await supabase
    .from('learning_items')
    .insert({
      user_id: await userId(),
      title: title.trim(),
      category,
      priority,
      target_date: targetDate || null,
      status: 'planned',
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function setStatus(id, status) {
  const { data, error } = await supabase
    .from('learning_items')
    .update({ status })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

async function logDailyFocus(userId, weekStart, date, minutes) {
  const { data: existing, error: pickError } = await supabase
    .from('weekly_retros')
    .select('id,daily_focus_log')
    .eq('user_id', userId)
    .eq('week_start_date', weekStart)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (pickError) throw pickError

  const log = {
    ...(existing?.daily_focus_log ?? {}),
    [date]: Number(existing?.daily_focus_log?.[date] ?? 0) + minutes,
  }

  if (existing) {
    const { error } = await supabase
      .from('weekly_retros')
      .update({ daily_focus_log: log })
      .eq('id', existing.id)
    if (error) throw error
    return
  }

  const { error } = await supabase.from('weekly_retros').insert({
    user_id: userId,
    week_start_date: weekStart,
    wins_summary: '',
    next_week_focus: '',
    daily_focus_log: log,
  })
  if (error) throw error
}

export async function addFocusMinutes(id, minutes) {
  const user = await userId()
  const { data: row, error: pickError } = await supabase
    .from('learning_items')
    .select('total_focus_minutes,focus_minutes')
    .eq('id', id)
    .single()
  if (pickError) throw pickError

  const total = (row.total_focus_minutes ?? 0) + minutes
  const focused = (row.focus_minutes ?? 0) + minutes
  const { data, error } = await supabase
    .from('learning_items')
    .update({ total_focus_minutes: total, focus_minutes: focused })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error

  await logDailyFocus(user, weekStartString(), todayString(), minutes)
  return data
}

export async function updateItem(id, patch) {
  const { data, error } = await supabase
    .from('learning_items')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function advanceReview(id, mode) {
  const { data: row, error: pickError } = await supabase
    .from('learning_items')
    .select('review_stage')
    .eq('id', id)
    .single()
  if (pickError) throw pickError

  if (mode === 'remember') {
    const stage = nextReviewStage(row.review_stage ?? 0)
    const { data, error } = await supabase
      .from('learning_items')
      .update({
        status: 'completed',
        review_stage: stage,
        next_review_at: nextReviewDate(stage),
      })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('learning_items')
    .update({ status: 'in_progress', review_stage: 0, next_review_at: null })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function completeReview(id, { feynmanNotes, selfQuizQa, proofOfWorkUrl, stage }) {
  const nextStage = nextReviewStage(Number(stage) || 0)
  const { data, error } = await supabase
    .from('learning_items')
    .update({
      feynman_notes: feynmanNotes,
      self_quiz_qa: selfQuizQa,
      proof_of_work_url: proofOfWorkUrl,
      status: 'mastered',
      review_stage: nextStage,
      next_review_at: nextReviewDate(nextStage),
    })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function archiveItem(id, archived) {
  const { data, error } = await supabase
    .from('learning_items')
    .update({ status: archived ? 'archived' : 'planned' })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteItem(id) {
  const { error } = await supabase.from('learning_items').delete().eq('id', id)
  if (error) throw error
}
