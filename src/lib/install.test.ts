import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DISMISS_DAYS,
  DISMISS_KEY,
  getInstallState,
  installMode,
  isIOS,
  isStandalone,
  promptInstall,
  rememberDismiss,
  resetInstallState,
  startInstallListener,
  subscribeInstall,
  wasDismissed,
  type BeforeInstallPromptEvent,
} from './install'

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'

function fakeInstallEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as BeforeInstallPromptEvent
  Object.assign(event, {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome }),
  })
  return event
}

describe('isIOS', () => {
  it('reconhece iPhone e iPad que se apresenta como Mac', () => {
    expect(isIOS({ userAgent: IPHONE })).toBe(true)
    expect(isIOS({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true)
  })

  it('não confunde com Android nem com Mac de verdade', () => {
    expect(isIOS({ userAgent: ANDROID })).toBe(false)
    expect(isIOS({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false)
  })
})

describe('isStandalone', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete (navigator as Navigator & { standalone?: boolean }).standalone
  })

  it('é falso numa aba comum do navegador', () => {
    expect(isStandalone()).toBe(false)
  })

  it('é verdadeiro quando aberto como app instalado', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(display-mode: standalone)' }))
    expect(isStandalone()).toBe(true)
  })

  it('é verdadeiro no iPhone pela tela de início', () => {
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true })
    expect(isStandalone()).toBe(true)
  })
})

describe('installMode', () => {
  it('não mostra nada quando já está instalado', () => {
    expect(installMode({ installed: true, canPrompt: true, ios: true })).toBeNull()
  })
  it('usa a janela do navegador quando ela existe', () => {
    expect(installMode({ installed: false, canPrompt: true, ios: false })).toBe('prompt')
  })
  it('no iPhone mostra a instrução', () => {
    expect(installMode({ installed: false, canPrompt: false, ios: true })).toBe('ios')
  })
  it('no computador sem janela de instalar, não mostra nada', () => {
    expect(installMode({ installed: false, canPrompt: false, ios: false })).toBeNull()
  })
})

describe('evento de instalar', () => {
  beforeEach(() => resetInstallState())
  afterEach(() => resetInstallState())

  it('guarda o evento, impede a janela automática e avisa quem escuta', () => {
    startInstallListener()
    const listener = vi.fn()
    subscribeInstall(listener)
    const event = fakeInstallEvent()
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(getInstallState().deferred).toBe(event)
    expect(listener).toHaveBeenCalled()
  })

  it('abre a janela uma vez só e devolve se a pessoa aceitou', async () => {
    startInstallListener()
    const event = fakeInstallEvent('accepted')
    window.dispatchEvent(event)
    await expect(promptInstall()).resolves.toBe(true)
    expect(event.prompt).toHaveBeenCalledTimes(1)
    expect(getInstallState().deferred).toBeNull()
    await expect(promptInstall()).resolves.toBe(false)
  })

  it('quando a pessoa recusa, devolve falso', async () => {
    startInstallListener()
    window.dispatchEvent(fakeInstallEvent('dismissed'))
    await expect(promptInstall()).resolves.toBe(false)
  })

  it('marca como instalado quando o navegador avisa', () => {
    startInstallListener()
    window.dispatchEvent(fakeInstallEvent())
    window.dispatchEvent(new Event('appinstalled'))
    expect(getInstallState()).toEqual({ deferred: null, installed: true })
  })
})

describe('aviso fechado', () => {
  beforeEach(() => localStorage.clear())

  it('fica escondido por 30 dias depois de fechar', () => {
    const now = Date.UTC(2026, 11, 18)
    expect(wasDismissed(now)).toBe(false)
    rememberDismiss(now)
    expect(localStorage.getItem(DISMISS_KEY)).toBe(String(now))
    expect(wasDismissed(now + (DISMISS_DAYS - 1) * 86_400_000)).toBe(true)
    expect(wasDismissed(now + DISMISS_DAYS * 86_400_000)).toBe(false)
  })

  it('ignora valor estranho guardado', () => {
    localStorage.setItem(DISMISS_KEY, 'abc')
    expect(wasDismissed()).toBe(false)
  })
})
