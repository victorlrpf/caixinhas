import { supabase } from '../supabase'
import type { Tables } from '../database.types'

export type Profile = Tables<'profiles'>

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
  if (error) throw error
  return data
}

export async function updateProfile(
  userId: string,
  values: { full_name?: string; avatar_url?: string | null },
) {
  const { data, error } = await supabase
    .from('profiles')
    .update(values)
    .eq('id', userId)
    .select()
    .single()
  if (error) throw error
  return data
}

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!ALLOWED.includes(file.type)) throw new Error('Use uma foto JPG, PNG ou WEBP.')
  if (file.size > 2 * 1024 * 1024) throw new Error('A foto precisa ter até 2 MB.')
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg')
  const path = `${userId}/avatar.${ext}`
  const { error } = await supabase.storage.from('avatars').upload(path, file, {
    upsert: true,
    contentType: file.type,
    cacheControl: '3600',
  })
  if (error) throw error
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  // o parâmetro evita que o navegador mostre a foto antiga do cache
  return `${data.publicUrl}?v=${Date.now()}`
}
