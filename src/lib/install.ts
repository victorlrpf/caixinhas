/** Evento do Chrome/Android que permite abrir a janela de instalar quando quisermos */
export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type InstallMode = 'prompt' | 'ios' | null

type NavigatorLike = { userAgent: string; maxTouchPoints?: number; standalone?: boolean }

/** iPhone, iPad ou iPad que se apresenta como Mac (tem toque) */
export function isIOS(nav: NavigatorLike = navigator) {
  if (/iphone|ipad|ipod/i.test(nav.userAgent)) return true
  return /macintosh/i.test(nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1
}

/** O app já está aberto como app instalado (tela cheia), e não na aba do navegador */
export function isStandalone(win: Window = window) {
  const nav = win.navigator as Navigator & { standalone?: boolean }
  if (nav.standalone) return true
  return win.matchMedia?.('(display-mode: standalone)').matches ?? false
}

/** Qual aviso de instalar mostrar */
export function installMode(state: {
  installed: boolean
  canPrompt: boolean
  ios: boolean
}): InstallMode {
  if (state.installed) return null
  if (state.canPrompt) return 'prompt'
  if (state.ios) return 'ios'
  return null
}

// --- guarda o evento de instalar, que pode chegar antes do React montar ---

type State = { deferred: BeforeInstallPromptEvent | null; installed: boolean }

let state: State = { deferred: null, installed: false }
let started = false
const listeners = new Set<() => void>()

function setState(next: Partial<State>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

export function startInstallListener(win: Window = window) {
  if (started) return
  started = true
  state = { ...state, installed: isStandalone(win) }
  win.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    setState({ deferred: e as BeforeInstallPromptEvent })
  })
  win.addEventListener('appinstalled', () => setState({ deferred: null, installed: true }))
  win
    .matchMedia?.('(display-mode: standalone)')
    .addEventListener?.('change', () => setState({ installed: isStandalone(win) }))
}

export function subscribeInstall(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getInstallState() {
  return state
}

/** Abre a janela de instalar do Android. Devolve se a pessoa aceitou */
export async function promptInstall() {
  const event = state.deferred
  if (!event) return false
  await event.prompt()
  const { outcome } = await event.userChoice
  // o mesmo evento não pode ser usado duas vezes
  setState({ deferred: null })
  return outcome === 'accepted'
}

/** Só para os testes: volta ao estado inicial */
export function resetInstallState() {
  state = { deferred: null, installed: false }
  started = false
  listeners.clear()
}

// --- aviso fechado pela pessoa ---

export const DISMISS_KEY = 'caixinha:aviso-instalar-fechado'
export const DISMISS_DAYS = 30

export function wasDismissed(now = Date.now(), storage: Storage = localStorage) {
  try {
    const at = Number(storage.getItem(DISMISS_KEY))
    if (!at) return false
    return now - at < DISMISS_DAYS * 24 * 60 * 60 * 1000
  } catch {
    return false
  }
}

export function rememberDismiss(now = Date.now(), storage: Storage = localStorage) {
  try {
    storage.setItem(DISMISS_KEY, String(now))
  } catch {
    // navegação privada sem armazenamento: o aviso volta na próxima visita
  }
}
