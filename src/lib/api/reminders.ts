import { supabase } from '../supabase'
import type { ReminderRow } from '../reminders'

/** Lembretes deste mês de quem está logado (uma linha por caixinha com lembrete) */
export async function listMyReminders(): Promise<ReminderRow[]> {
  const { data, error } = await supabase.from('my_deposit_reminders').select('*')
  if (error) throw error
  return data
}

/**
 * Chave pública das notificações (VAPID). Não é segredo: o navegador usa para saber que as
 * notificações vêm deste app. A chave privada fica só no Supabase.
 */
export async function getPushPublicKey(): Promise<string> {
  const { data, error } = await supabase.rpc('push_public_key')
  if (error) throw error
  if (!data) throw new Error('As notificações ainda não estão prontas. Tente de novo mais tarde.')
  return data
}

/** Liga a notificação deste aparelho para a conta logada */
export async function savePushSubscription(input: {
  endpoint: string
  p256dh: string
  auth: string
  userAgent?: string
}) {
  const { error } = await supabase.rpc('save_push_subscription', {
    p_endpoint: input.endpoint,
    p_p256dh: input.p256dh,
    p_auth: input.auth,
    p_user_agent: input.userAgent ?? null,
  })
  if (error) throw error
}

/** Desliga a notificação deste aparelho */
export async function deletePushSubscription(endpoint: string) {
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
  if (error) throw error
}

/** Pede uma notificação de teste para os aparelhos da conta logada */
export async function sendTestPush(): Promise<{ sent: number; gone: number; failed: number }> {
  const { data, error } = await supabase.functions.invoke('lembretes-deposito', {
    body: { mode: 'test' },
  })
  if (error) throw error
  return data
}
