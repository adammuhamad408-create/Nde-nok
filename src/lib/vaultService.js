import { supabase } from './supabase.js'

async function userId() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesi login habis. Masuk lagi.')
  return user.id
}

export async function listVault() {
  const { data, error } = await supabase
    .from('learning_vault')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createVault({
  entryType,
  title,
  category,
  problemOrContext,
  solutionOrCode,
  tags,
  learningItemId,
}) {
  const { data, error } = await supabase
    .from('learning_vault')
    .insert({
      user_id: await userId(),
      entry_type: entryType,
      title: title.trim(),
      category: category || 'Web Dev',
      problem_or_context: problemOrContext || null,
      solution_or_code: solutionOrCode,
      tags,
      learning_item_id: learningItemId || null,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateVault(id, patch) {
  const { data, error } = await supabase
    .from('learning_vault')
    .update({
      entry_type: patch.entryType,
      title: patch.title,
      category: patch.category,
      problem_or_context: patch.problemOrContext || null,
      solution_or_code: patch.solutionOrCode,
      tags: patch.tags,
      learning_item_id: patch.learningItemId || null,
    })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteVault(id) {
  const { error } = await supabase.from('learning_vault').delete().eq('id', id)
  if (error) throw error
}
