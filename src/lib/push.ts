import { isIOS, isStandalone } from './install'

/** Chave em base64 url-safe para os bytes que o navegador pede */
export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded =
    value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  const raw = atob(padded)
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

/**
 * Situação das notificações neste aparelho:
 * - unsupported: o navegador não tem notificação de app
 * - needs-install: iPhone/iPad, que só deixa ligar com o app instalado na tela de início
 * - denied: a pessoa bloqueou as notificações do site no navegador
 * - enabled / disabled: ligado ou não neste aparelho
 */
export type PushStatus = 'unsupported' | 'needs-install' | 'denied' | 'enabled' | 'disabled'

export type PushEnv = {
  hasServiceWorker: boolean
  hasPushManager: boolean
  hasNotification: boolean
  permission: NotificationPermission | null
  ios: boolean
  standalone: boolean
  subscribed: boolean
}

export function pushStatus(env: PushEnv): PushStatus {
  if (env.ios && !env.standalone) return 'needs-install'
  if (!env.hasServiceWorker || !env.hasPushManager || !env.hasNotification) return 'unsupported'
  if (env.permission === 'denied') return 'denied'
  return env.subscribed && env.permission === 'granted' ? 'enabled' : 'disabled'
}

/** O que o navegador deste aparelho tem, sem a inscrição */
export function readPushEnv(): Omit<PushEnv, 'subscribed'> {
  return {
    hasServiceWorker: 'serviceWorker' in navigator,
    hasPushManager: typeof window !== 'undefined' && 'PushManager' in window,
    hasNotification: typeof Notification !== 'undefined',
    permission: typeof Notification !== 'undefined' ? Notification.permission : null,
    ios: isIOS(),
    standalone: isStandalone(),
  }
}

/** Inscrição de push deste aparelho, se houver */
export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator)) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager?.getSubscription()) ?? null
}

/** Dados da inscrição no formato que o banco guarda */
export function subscriptionKeys(sub: PushSubscription) {
  const json = sub.toJSON()
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!json.endpoint || !p256dh || !auth) {
    throw new Error('O navegador não devolveu as chaves da notificação. Tente de novo.')
  }
  return { endpoint: json.endpoint, p256dh, auth }
}
