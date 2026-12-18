import { supabase } from '../supabase'
import { currentSubscription } from '../push'
import { deletePushSubscription } from './reminders'

async function forgetThisDevice() {
  const sub = await currentSubscription()
  if (!sub) return
  await deletePushSubscription(sub.endpoint)
  await sub.unsubscribe()
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signUp(
  fullName: string,
  email: string,
  password: string,
  redirectTo: string,
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: redirectTo },
  })
  if (error) throw error
  return { needsConfirmation: !data.session }
}

export async function sendPasswordReset(email: string, redirectTo: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
  if (error) throw error
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

export async function signOut() {
  // este aparelho para de receber os lembretes da conta que saiu
  await forgetThisDevice().catch(() => {})
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}
