import { describe, expect, it } from 'vitest'
import { base64UrlToBytes, pushStatus, subscriptionKeys, type PushEnv } from './push'

const env = (over: Partial<PushEnv> = {}): PushEnv => ({
  hasServiceWorker: true,
  hasPushManager: true,
  hasNotification: true,
  permission: 'default',
  ios: false,
  standalone: false,
  subscribed: false,
  ...over,
})

describe('situação das notificações', () => {
  it('iPhone fora do app instalado pede para instalar', () => {
    expect(pushStatus(env({ ios: true }))).toBe('needs-install')
    expect(pushStatus(env({ ios: true, standalone: true }))).toBe('disabled')
  })

  it('sem suporte do navegador', () => {
    expect(pushStatus(env({ hasPushManager: false }))).toBe('unsupported')
    expect(pushStatus(env({ hasServiceWorker: false }))).toBe('unsupported')
    expect(pushStatus(env({ hasNotification: false }))).toBe('unsupported')
  })

  it('bloqueado, ligado e desligado', () => {
    expect(pushStatus(env({ permission: 'denied' }))).toBe('denied')
    expect(pushStatus(env({ permission: 'granted', subscribed: true }))).toBe('enabled')
    expect(pushStatus(env({ permission: 'granted' }))).toBe('disabled')
    // inscrição antiga sem permissão conta como desligado
    expect(pushStatus(env({ permission: 'default', subscribed: true }))).toBe('disabled')
  })
})

describe('chaves', () => {
  it('converte base64 url-safe sem preenchimento', () => {
    expect(Array.from(base64UrlToBytes('AQID'))).toEqual([1, 2, 3])
    expect(Array.from(base64UrlToBytes('-_8'))).toEqual([251, 255])
  })

  it('lê endpoint e chaves da inscrição', () => {
    const sub = {
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/x',
        keys: { p256dh: 'p', auth: 'a' },
      }),
    } as unknown as PushSubscription
    expect(subscriptionKeys(sub)).toEqual({
      endpoint: 'https://fcm.googleapis.com/x',
      p256dh: 'p',
      auth: 'a',
    })
    const broken = { toJSON: () => ({ endpoint: 'x', keys: {} }) } as unknown as PushSubscription
    expect(() => subscriptionKeys(broken)).toThrow('chaves da notificação')
  })
})
