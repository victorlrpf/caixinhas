import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DISMISS_KEY, resetInstallState, type BeforeInstallPromptEvent } from '@/lib/install'
import { InstallBanner } from './InstallBanner'

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'

function sendInstallEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as BeforeInstallPromptEvent
  Object.assign(event, {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome }),
  })
  act(() => {
    window.dispatchEvent(event)
  })
  return event
}

function setUserAgent(ua: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua)
}

describe('InstallBanner', () => {
  beforeEach(() => {
    resetInstallState()
    localStorage.clear()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    resetInstallState()
  })

  it('não aparece no computador sem a janela de instalar', () => {
    render(<InstallBanner />)
    expect(screen.queryByRole('region', { name: 'Instalar app' })).not.toBeInTheDocument()
  })

  it('no Android aparece quando o navegador oferece e abre a janela ao tocar', async () => {
    render(<InstallBanner />)
    const event = sendInstallEvent()
    expect(screen.getByText('Instale a Caixinha no celular')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Instalar app' }))
    expect(event.prompt).toHaveBeenCalledTimes(1)
    // o evento só vale uma vez: o aviso some
    expect(screen.queryByText('Instale a Caixinha no celular')).not.toBeInTheDocument()
  })

  it('some quando o app termina de instalar', () => {
    render(<InstallBanner />)
    sendInstallEvent()
    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })
    expect(screen.queryByRole('region', { name: 'Instalar app' })).not.toBeInTheDocument()
  })

  it('no iPhone mostra o caminho Compartilhar e Adicionar à Tela de Início', () => {
    setUserAgent(IPHONE)
    render(<InstallBanner />)
    expect(screen.getByText('Instale a Caixinha no iPhone')).toBeInTheDocument()
    expect(screen.getByText('Compartilhar')).toBeInTheDocument()
    expect(screen.getByText('Adicionar à Tela de Início')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument()
  })

  it('dá para fechar e continua fechado na próxima visita', async () => {
    setUserAgent(IPHONE)
    const { unmount } = render(<InstallBanner />)
    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso de instalar' }))
    expect(screen.queryByText('Instale a Caixinha no iPhone')).not.toBeInTheDocument()
    expect(localStorage.getItem(DISMISS_KEY)).not.toBeNull()

    unmount()
    render(<InstallBanner />)
    expect(screen.queryByText('Instale a Caixinha no iPhone')).not.toBeInTheDocument()
  })

  it('no perfil continua visível mesmo depois de fechar o aviso, e sem botão de fechar', () => {
    setUserAgent(IPHONE)
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    render(<InstallBanner variant="card" />)
    expect(screen.getByText('Instale a Caixinha no iPhone')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Fechar aviso de instalar' }),
    ).not.toBeInTheDocument()
  })

  it('não aparece quando já está aberto como app instalado', () => {
    setUserAgent(IPHONE)
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true })
    try {
      render(<InstallBanner />)
      expect(screen.queryByRole('region', { name: 'Instalar app' })).not.toBeInTheDocument()
    } finally {
      delete (navigator as Navigator & { standalone?: boolean }).standalone
    }
  })
})
