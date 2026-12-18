import { supabase } from '../supabase'
import type { Tables } from '../database.types'

export type Invite = Tables<'invites'>
export type InvitePreview = {
  group_id: string | null
  group_name: string | null
  emoji: string | null
  color: string | null
  owner_name: string | null
  members_count: number | null
  status: 'valid' | 'expired' | 'revoked' | 'exhausted' | 'archived' | 'not_found'
  already_member: boolean
}

export async function getActiveInvite(groupId: string): Promise<Invite | null> {
  const { data, error } = await supabase
    .from('invites')
    .select('*')
    .eq('group_id', groupId)
    .is('revoked_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (data && data.expires_at && new Date(data.expires_at) < new Date()) return null
  return data
}

export async function createInvite(groupId: string): Promise<Invite> {
  const { data, error } = await supabase.rpc('create_invite', { p_group_id: groupId })
  if (error) throw error
  return data as Invite
}

export async function revokeInvite(inviteId: string) {
  const { error } = await supabase
    .from('invites')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', inviteId)
  if (error) throw error
}

export async function previewInvite(code: string): Promise<InvitePreview> {
  const { data, error } = await supabase.rpc('preview_invite', { p_code: code })
  if (error) throw error
  const row = (data ?? [])[0]
  return (row ?? { status: 'not_found', already_member: false }) as InvitePreview
}

export async function joinByCode(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_group_by_code', { p_code: code })
  if (error) throw error
  return data
}

export async function removeMember(groupId: string, userId: string) {
  const { error, count } = await supabase
    .from('group_members')
    .delete({ count: 'exact' })
    .eq('group_id', groupId)
    .eq('user_id', userId)
  if (error) throw error
  if (count === 0) throw new Error('Não foi possível remover essa pessoa.')
}

/** Código de convite: 8 caracteres, sem 0, O, 1 e I */
export function normalizeCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8)
}

export function inviteUrl(code: string): string {
  return `${window.location.origin}/convite/${code}`
}

export function whatsappShareUrl(groupName: string, code: string): string {
  const text = `Entra na minha caixinha "${groupName}" no Caixinha: ${inviteUrl(code)} (código ${code})`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
