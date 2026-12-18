import { useCallback, useEffect, useState } from 'react'
import {
  base64UrlToBytes,
  currentSubscription,
  pushStatus,
  readPushEnv,
  subscriptionKeys,
  type PushStatus,
} from '@/lib/push'
import {
  deletePushSubscription,
  getPushPublicKey,
  savePushSubscription,
  sendTestPush,
} from '@/lib/api/reminders'

/** Liga, desliga e testa as notificações de lembrete neste aparelho */
export function usePush() {
  const [status, setStatus] = useState<PushStatus | 'loading'>('loading')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [message, setMessage] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const env = readPushEnv()
    const subscribed = await currentSubscription().then(
      (sub) => !!sub,
      () => false,
    )
    setStatus(pushStatus({ ...env, subscribed }))
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function run(fn: () => Promise<string | null>) {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      setMessage(await fn())
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
      await refresh()
    }
  }

  const enable = () =>
    run(async () => {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        return permission === 'denied'
          ? null
          : 'As notificações não foram liberadas. Toque de novo quando quiser ligar.'
      }
      const key = await getPushPublicKey()
      const reg = await navigator.serviceWorker.ready
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToBytes(key),
        }))
      await savePushSubscription({ ...subscriptionKeys(sub), userAgent: navigator.userAgent })
      return 'Notificações ligadas neste aparelho.'
    })

  const disable = () =>
    run(async () => {
      const sub = await currentSubscription()
      if (sub) {
        await deletePushSubscription(sub.endpoint)
        await sub.unsubscribe()
      }
      return 'Notificações desligadas neste aparelho.'
    })

  const test = () =>
    run(async () => {
      const r = await sendTestPush()
      if (r.sent > 0) return 'Notificação de teste enviada. Ela chega em alguns segundos.'
      return 'Nenhum aparelho recebeu. Desligue e ligue as notificações de novo.'
    })

  return { status, busy, error, message, enable, disable, test }
}
