import { useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  getInstallState,
  installMode,
  isIOS,
  promptInstall,
  startInstallListener,
  subscribeInstall,
} from '@/lib/install'

/** Diz se dá para oferecer a instalação e como (janela do Android ou instrução do iPhone) */
export function useInstallPrompt() {
  useEffect(() => startInstallListener(), [])
  const state = useSyncExternalStore(subscribeInstall, getInstallState, getInstallState)
  const ios = useMemo(() => isIOS(), [])
  const mode = installMode({ installed: state.installed, canPrompt: !!state.deferred, ios })
  return { mode, install: promptInstall }
}
