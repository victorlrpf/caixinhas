import { supabase } from '../supabase'
import type { Tables } from '../database.types'

export type Withdrawal = Tables<'withdrawals'>
export type WithdrawalWithAuthor = Withdrawal & {
  author: { full_name: string; avatar_url: string | null } | null
}

export type WithdrawalInput = {
  amount_cents: number
  institution: string
  withdrawn_on: string
  reason: string | null
}

export type WithdrawalFilters = { userId?: string; institution?: string; month?: string }

const SELECT = '*, author:profiles!withdrawals_user_id_fkey(full_name, avatar_url)'

export async function listWithdrawals(
  groupId: string,
  filters: WithdrawalFilters = {},
  limit?: number,
) {
  let q = supabase
    .from('withdrawals')
    .select(SELECT)
    .eq('group_id', groupId)
    .order('withdrawn_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (filters.userId) q = q.eq('user_id', filters.userId)
  if (filters.institution) q = q.eq('institution', filters.institution)
  if (filters.month) {
    const [y, m] = filters.month.split('-').map(Number)
    const start = `${filters.month}-01`
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
    q = q.gte('withdrawn_on', start).lt('withdrawn_on', next)
  }
  if (limit) q = q.limit(limit)
  const { data, error } = await q
  if (error) throw error
  return data as unknown as WithdrawalWithAuthor[]
}

export async function getWithdrawal(id: string): Promise<WithdrawalWithAuthor> {
  const { data, error } = await supabase
    .from('withdrawals')
    .select(SELECT)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Retirada não encontrada.')
  return data as unknown as WithdrawalWithAuthor
}

export async function createWithdrawal(groupId: string, userId: string, input: WithdrawalInput) {
  const { data, error } = await supabase
    .from('withdrawals')
    .insert({ ...input, group_id: groupId, user_id: userId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateWithdrawal(id: string, input: WithdrawalInput) {
  const { data, error } = await supabase
    .from('withdrawals')
    .update(input)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteWithdrawal(id: string) {
  const { error, count } = await supabase
    .from('withdrawals')
    .delete({ count: 'exact' })
    .eq('id', id)
  if (error) throw error
  if (count === 0) throw new Error('Você não tem permissão para apagar esta retirada.')
}
