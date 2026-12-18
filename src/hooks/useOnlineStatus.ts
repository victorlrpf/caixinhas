import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

const getOnline = () => navigator.onLine
const getServer = () => true

/** true enquanto o aparelho tem conexão */
export function useOnlineStatus() {
  return useSyncExternalStore(subscribe, getOnline, getServer)
}
