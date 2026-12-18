import { supabase } from '../supabase'
import type { Tables } from '../database.types'

export type Group = Tables<'groups'>
export type GroupProgress = Tables<'group_progress'>
export type MemberTotal = Tables<'member_totals'>
export type GroupWithProgress = Group & { progress: GroupProgress | null }

export type GroupInput = {
  name: string
  description: string | null
  goal_cents: number
  target_date: string | null
  icon: string
  color: string
  reminder_day: number | null
}

export async function listMyGroups(): Promise<GroupWithProgress[]> {
  const [groups, progress] = await Promise.all([
    supabase.from('groups').select('*').order('created_at', { ascending: false }),
    supabase.from('group_progress').select('*'),
  ])
  if (groups.error) throw groups.error
  if (progress.error) throw progress.error
  const byId = new Map(progress.data.map((p) => [p.group_id, p]))
  return groups.data.map((g) => ({ ...g, progress: byId.get(g.id) ?? null }))
}

export async function getGroup(id: string): Promise<GroupWithProgress> {
  const [group, progress] = await Promise.all([
    supabase.from('groups').select('*').eq('id', id).maybeSingle(),
    supabase.from('group_progress').select('*').eq('group_id', id).maybeSingle(),
  ])
  if (group.error) throw group.error
  if (!group.data) throw new Error('Caixinha não encontrada ou você não participa dela.')
  if (progress.error) throw progress.error
  return { ...group.data, progress: progress.data }
}

export async function createGroup(ownerId: string, input: GroupInput): Promise<Group> {
  const { data, error } = await supabase
    .from('groups')
    .insert({ ...input, owner_id: ownerId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateGroup(
  id: string,
  input: Partial<GroupInput> & { archived_at?: string | null },
) {
  const { data, error } = await supabase.from('groups').update(input).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteGroup(id: string) {
  const { error } = await supabase.from('groups').delete().eq('id', id)
  if (error) throw error
}

export async function listMemberTotals(groupId: string): Promise<MemberTotal[]> {
  const { data, error } = await supabase
    .from('member_totals')
    .select('*')
    .eq('group_id', groupId)
    .order('total_cents', { ascending: false })
  if (error) throw error
  return data
}

export type MonthlyTotal = Tables<'group_monthly_totals'>

/** Quanto entrou e saiu da caixinha em cada mês (para o gráfico de evolução) */
export async function listMonthlyTotals(groupId: string): Promise<MonthlyTotal[]> {
  const { data, error } = await supabase
    .from('group_monthly_totals')
    .select('*')
    .eq('group_id', groupId)
    .order('month', { ascending: true })
  if (error) throw error
  return data
}
