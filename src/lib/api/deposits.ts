import { supabase } from '../supabase'
import type { Tables } from '../database.types'

export type Deposit = Tables<'deposits'>
export type DepositWithAuthor = Deposit & {
  author: { full_name: string; avatar_url: string | null } | null
}

export type DepositInput = {
  amount_cents: number
  institution: string
  deposited_on: string
  note: string | null
}

export type DepositFilters = { userId?: string; institution?: string; month?: string }

const SELECT = '*, author:profiles!deposits_user_id_fkey(full_name, avatar_url)'

export async function listDeposits(groupId: string, filters: DepositFilters = {}, limit?: number) {
  let q = supabase
    .from('deposits')
    .select(SELECT)
    .eq('group_id', groupId)
    .order('deposited_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (filters.userId) q = q.eq('user_id', filters.userId)
  if (filters.institution) q = q.eq('institution', filters.institution)
  if (filters.month) {
    const [y, m] = filters.month.split('-').map(Number)
    const start = `${filters.month}-01`
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
    q = q.gte('deposited_on', start).lt('deposited_on', next)
  }
  if (limit) q = q.limit(limit)
  const { data, error } = await q
  if (error) throw error
  return data as unknown as DepositWithAuthor[]
}

export async function getDeposit(id: string): Promise<DepositWithAuthor> {
  const { data, error } = await supabase.from('deposits').select(SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Depósito não encontrado.')
  return data as unknown as DepositWithAuthor
}

export async function createDeposit(groupId: string, userId: string, input: DepositInput) {
  const { data, error } = await supabase
    .from('deposits')
    .insert({ ...input, group_id: groupId, user_id: userId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateDeposit(id: string, input: DepositInput) {
  const { data, error } = await supabase
    .from('deposits')
    .update(input)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteDeposit(id: string) {
  const { error, count } = await supabase.from('deposits').delete({ count: 'exact' }).eq('id', id)
  if (error) throw error
  if (count === 0) throw new Error('Você não tem permissão para apagar este depósito.')
}

/** Bancos e caixinhas mais comuns, sugeridos no formulário (o campo aceita qualquer texto). */
export const COMMON_INSTITUTIONS = [
  'Nubank',
  'Inter',
  'Itaú',
  'Bradesco',
  'Banco do Brasil',
  'Caixa',
  'Santander',
  'C6 Bank',
  'PicPay',
  'Mercado Pago',
  'PagBank',
  'Sicredi',
  'Sicoob',
  'BTG',
  'Neon',
  'Cofrinho em casa',
]
