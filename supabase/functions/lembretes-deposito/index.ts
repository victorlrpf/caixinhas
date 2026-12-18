// Envia as notificações de lembrete de depósito (Web Push do app instalado).
//
// Modos (corpo JSON):
// - { mode: "cron" }  chamado todo dia pelo agendamento do banco (cabeçalho x-cron-secret).
//   Avisa quem tem aparelho ligado, ainda não depositou no mês e já passou do dia combinado.
// - { mode: "setup" } (cabeçalho x-cron-secret) gera as chaves VAPID na primeira vez e guarda no Vault.
// - { mode: "test" }  chamado pelo app com o login da pessoa; manda uma notificação de teste
//   para os aparelhos dela.
//
// As chaves e o segredo ficam no Vault do Supabase e são lidos pela chave de serviço.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import * as webpush from 'jsr:@negrel/webpush@0.5.0'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const SITE = 'https://caixinhas-azure.vercel.app'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })

const PUSH_HOST =
  /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*push\.apple\.com)\//

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

type Sub = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string }
type Due = {
  group_id: string
  group_name: string
  user_id: string
  reminder_day: number
  due_on: string
  month: string
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

function sameSecret(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function secrets() {
  const { data, error } = await db.rpc('reminder_secrets').single()
  if (error) throw error
  return data as { cron_secret: string | null; vapid_keys: string | null }
}

let server: webpush.ApplicationServer | null = null
async function appServer(vapidJson: string) {
  if (!server) {
    const keys = await webpush.importVapidKeys(JSON.parse(vapidJson))
    server = await webpush.ApplicationServer.new({ contactInformation: SITE, vapidKeys: keys })
  }
  return server
}

async function send(
  vapidJson: string,
  sub: Sub,
  payload: Record<string, string>,
): Promise<'ok' | 'gone' | 'error'> {
  if (!PUSH_HOST.test(sub.endpoint)) return 'gone'
  try {
    const s = (await appServer(vapidJson)).subscribe({
      endpoint: sub.endpoint,
      keys: { p256dh: sub.p256dh, auth: sub.auth },
    })
    await s.pushTextMessage(JSON.stringify(payload), { ttl: 60 * 60 * 24 })
    return 'ok'
  } catch (e) {
    if (e instanceof webpush.PushMessageError) {
      const status = e.response.status
      if (status === 404 || status === 410) return 'gone'
      console.error('push recusado', sub.id, status, await e.response.text().catch(() => ''))
    } else {
      console.error('push falhou', sub.id, String(e))
    }
    return 'error'
  }
}

/** Envia para os aparelhos, apaga os que não existem mais e marca os que receberam */
async function deliver(vapidJson: string, subs: Sub[], payload: Record<string, string>) {
  const results = await Promise.all(subs.map((s) => send(vapidJson, s, payload)))
  const gone = subs.filter((_, i) => results[i] === 'gone').map((s) => s.id)
  const ok = subs.filter((_, i) => results[i] === 'ok').map((s) => s.id)
  if (gone.length) await db.from('push_subscriptions').delete().in('id', gone)
  if (ok.length) {
    await db
      .from('push_subscriptions')
      .update({ last_sent_at: new Date().toISOString() })
      .in('id', ok)
  }
  return { sent: ok.length, gone: gone.length, failed: results.filter((r) => r === 'error').length }
}

function reminderPayload(d: Due) {
  const month = MONTHS[Number(d.month.slice(5, 7)) - 1]
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(),
  )
  const body =
    d.due_on === today
      ? `Hoje é o dia combinado. Você ainda não registrou depósito em ${month}.`
      : `Você ainda não registrou depósito em ${month}. O dia combinado era ${Number(d.due_on.slice(8, 10))}.`
  return {
    title: `Lembrete: ${d.group_name}`,
    body,
    url: `/caixinhas/${d.group_id}/depositar`,
    tag: `lembrete-${d.group_id}-${d.month}`,
  }
}

async function runCron(vapidJson: string) {
  const { data: due, error } = await db.rpc('due_deposit_reminders')
  if (error) throw error
  const list = (due ?? []) as Due[]
  if (list.length === 0) return { due: 0, sent: 0, gone: 0, failed: 0 }

  const users = [...new Set(list.map((d) => d.user_id))]
  const { data: subs, error: subsError } = await db
    .from('push_subscriptions')
    .select('id, user_id, endpoint, p256dh, auth')
    .in('user_id', users)
  if (subsError) throw subsError
  const byUser = new Map<string, Sub[]>()
  for (const s of (subs ?? []) as Sub[]) {
    byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s])
  }

  const total = { due: list.length, sent: 0, gone: 0, failed: 0 }
  for (const d of list) {
    const r = await deliver(vapidJson, byUser.get(d.user_id) ?? [], reminderPayload(d))
    total.sent += r.sent
    total.gone += r.gone
    total.failed += r.failed
    if (r.sent > 0) {
      await db
        .from('reminder_deliveries')
        .upsert({ group_id: d.group_id, user_id: d.user_id, month: d.month })
    }
  }
  return total
}

async function setup() {
  const keys = await webpush.generateVapidKeys({ extractable: true })
  const exported = await webpush.exportVapidKeys(keys)
  const publicKey = await webpush.exportApplicationServerKey(keys)
  const { data, error } = await db.rpc('store_vapid_keys', {
    p_keys: JSON.stringify(exported),
    p_public: publicKey,
  })
  if (error) throw error
  return { created: data === true }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405)

  const body: { mode?: string } = await req.json().catch(() => ({}))

  try {
    const s = await secrets()
    const cronHeader = req.headers.get('x-cron-secret') ?? ''

    if (body.mode === 'cron' || body.mode === 'setup') {
      if (!s.cron_secret || !sameSecret(cronHeader, s.cron_secret)) {
        return json({ error: 'Não autorizado.' }, 401)
      }
      if (body.mode === 'setup') return json(await setup())
      if (!s.vapid_keys) return json({ error: 'Chaves de notificação ainda não criadas.' }, 503)
      return json(await runCron(s.vapid_keys))
    }

    if (body.mode === 'test') {
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
      const { data: auth, error: authError } = await db.auth.getUser(token)
      if (authError || !auth.user) return json({ error: 'Entre na sua conta.' }, 401)
      if (!s.vapid_keys) return json({ error: 'As notificações ainda não estão prontas.' }, 503)
      const { data: subs, error } = await db
        .from('push_subscriptions')
        .select('id, user_id, endpoint, p256dh, auth')
        .eq('user_id', auth.user.id)
      if (error) throw error
      return json(
        await deliver(s.vapid_keys, (subs ?? []) as Sub[], {
          title: 'Notificações ligadas',
          body: 'É assim que os lembretes de depósito vão chegar.',
          url: '/perfil',
          tag: 'teste',
        }),
      )
    }

    return json({ error: 'Modo desconhecido.' }, 400)
  } catch (e) {
    console.error(e)
    return json({ error: 'Não foi possível enviar agora.' }, 500)
  }
})
