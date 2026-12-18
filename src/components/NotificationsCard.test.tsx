import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createSupabaseMock } from '@/test/supabaseMock'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSupabaseMock> | null }))
vi.mock('@/lib/supabase', async () => {
  const { createSupabaseMock } = await import('@/test/supabaseMock')
  mock.current = createSupabaseMock()
  return { supabase: mock.current.client }
})

const { NotificationsCard } = await import('./NotificationsCard')
const sb = () => mock.current!

const KEY = 'AQID'
let subscription: {
  endpoint: string
  toJSON: () => unknown
  unsubscribe: ReturnType<typeof vi.fn>
} | null
let permission: NotificationPermission
const subscribe = vi.fn()

function fakeSub() {
  return {
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    toJSON: () => ({
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
      keys: { p256dh: 'chave-p', auth: 'chave-a' },
    }),
    unsubscribe: vi.fn(async () => {
      subscription = null
      return true
    }),
  }
}

beforeEach(() => {
  sb().reset()
  subscription = null
  permission = 'default'
  subscribe.mockReset().mockImplementation(async () => (subscription = fakeSub()))
  const reg = {
    pushManager: {
      getSubscription: async () => subscription,
      subscribe,
    },
  }
  vi.stubGlobal('PushManager', function PushManager() {})
  const FakeNotification = Object.defineProperties(function Notification() {}, {
    permission: { get: () => permission },
    requestPermission: { value: vi.fn(async () => (permission = 'granted')) },
  })
  vi.stubGlobal('Notification', FakeNotification)
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { ready: Promise.resolve(reg), getRegistration: async () => reg },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  // @ts-expect-error limpa o service worker falso
  delete navigator.serviceWorker
})

describe('notificações de lembrete', () => {
  it('liga: pede permissão, inscreve com a chave do servidor e salva o aparelho', async () => {
    sb().forRpc('push_public_key', { data: KEY })
    render(<NotificationsCard />)
    await userEvent.click(await screen.findByRole('button', { name: 'Ligar notificações' }))
    expect(await screen.findByText('Notificações ligadas neste aparelho.')).toBeInTheDocument()
    expect(Array.from(subscribe.mock.calls[0][0].applicationServerKey)).toEqual([1, 2, 3])
    expect(sb().callsOn('rpc:save_push_subscription')).toEqual([
      [
        'rpc',
        {
          p_endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
          p_p256dh: 'chave-p',
          p_auth: 'chave-a',
          p_user_agent: navigator.userAgent,
        },
      ],
    ])
    expect(screen.getByRole('button', { name: 'Enviar teste' })).toBeInTheDocument()
  })

  it('mostra o erro quando a chave do servidor ainda não existe', async () => {
    sb().forRpc('push_public_key', { data: null })
    render(<NotificationsCard />)
    await userEvent.click(await screen.findByRole('button', { name: 'Ligar notificações' }))
    expect(await screen.findByText(/ainda não estão prontas/)).toBeInTheDocument()
    expect(subscribe).not.toHaveBeenCalled()
  })

  it('envia teste e desliga, apagando o aparelho', async () => {
    permission = 'granted'
    subscription = fakeSub()
    sb().forFunction('lembretes-deposito', { data: { sent: 1, gone: 0, failed: 0 } })
    render(<NotificationsCard />)
    await userEvent.click(await screen.findByRole('button', { name: 'Enviar teste' }))
    expect(await screen.findByText(/Notificação de teste enviada/)).toBeInTheDocument()
    expect(sb().callsOn('fn:lembretes-deposito')).toEqual([['invoke', { body: { mode: 'test' } }]])

    const sub = subscription!
    await userEvent.click(screen.getByRole('button', { name: 'Desligar' }))
    expect(await screen.findByText('Notificações desligadas neste aparelho.')).toBeInTheDocument()
    expect(sub.unsubscribe).toHaveBeenCalled()
    expect(sb().callsOn('push_subscriptions')).toEqual([
      ['from', 'push_subscriptions'],
      ['delete'],
      ['eq', 'endpoint', 'https://fcm.googleapis.com/fcm/send/abc'],
    ])
    expect(screen.getByRole('button', { name: 'Ligar notificações' })).toBeInTheDocument()
  })

  it('explica quando as notificações estão bloqueadas', async () => {
    permission = 'denied'
    render(<NotificationsCard />)
    expect(await screen.findByText(/estão bloqueadas no navegador/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('explica quando o navegador não tem notificação de app', async () => {
    vi.stubGlobal('PushManager', undefined)
    // @ts-expect-error simula navegador sem PushManager
    delete window.PushManager
    render(<NotificationsCard />)
    expect(await screen.findByText(/não recebe notificações de app/)).toBeInTheDocument()
  })
})
