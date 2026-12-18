import { RotateCw, WifiOff } from 'lucide-react'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { Button } from './ui'

/** Tela simples por cima do app enquanto o aparelho está sem internet */
export function OfflineScreen() {
  const online = useOnlineStatus()
  if (online) return null

  return (
    <div
      role="alert"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-50 px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-center"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-200/70 text-zinc-600">
        <WifiOff className="h-7 w-7" />
      </span>
      <h1 className="mt-5 text-xl font-semibold tracking-tight">Sem internet</h1>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-500">
        A Caixinha precisa de conexão para mostrar saldos e registrar depósitos. Quando a internet
        voltar, esta tela some sozinha.
      </p>
      <Button
        variant="secondary"
        className="mt-6"
        icon={RotateCw}
        onClick={() => window.location.reload()}
      >
        Tentar de novo
      </Button>
    </div>
  )
}
