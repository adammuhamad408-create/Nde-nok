import { supabase } from './supabase.js'

async function userId() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesi login habis. Masuk lagi.')
  return user.id
}

export async function listRetros() {
  const { data, error } = await supabase
    .from('weekly_retros')
    .select('*')
    .order('week_start_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createRetro({ weekStart, winsSummary, blockersSummary, nextWeekFocus }) {
  const { data, error } = await supabase
    .from('weekly_retros')
    .insert({
      user_id: await userId(),
      week_start_date: weekStart,
      wins_summary: winsSummary,
      blockers_summary: blockersSummary || null,
      next_week_focus: nextWeekFocus,
    })
    .select()
    .single()
  if (error) throw error
  return data
}