import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  console.error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY. Veja o .env.example.')
}

export const supabase = createClient<Database>(
  url ?? 'http://localhost',
  anonKey ?? 'public-anon-key',
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  },
)
