import { registerSW } from 'virtual:pwa-register'

/**
 * Registra o service worker. Quando sai versão nova, ela assume sozinha e a página recarrega.
 * O app instalado pode ficar aberto por dias, então também procura versão nova sempre que
 * volta para a tela.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {})
      })
    },
  })
}
