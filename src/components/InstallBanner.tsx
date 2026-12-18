import { useState } from 'react'
import { Download, Share, SquarePlus, X } from 'lucide-react'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { rememberDismiss, wasDismissed } from '@/lib/install'
import { Button } from './ui'

type Props = {
  /** banner: aviso discreto que dá para fechar; card: sempre visível (tela de perfil) */
  variant?: 'banner' | 'card'
  className?: string
}

export function InstallBanner({ variant = 'banner', className = '' }: Props) {
  const { mode, install } = useInstallPrompt()
  const [dismissed, setDismissed] = useState(() => variant === 'banner' && wasDismissed())

  if (!mode || dismissed) return null

  const close = () => {
    rememberDismiss()
    setDismissed(true)
  }

  return (
    <section
      aria-label="Instalar app"
      className={`relative flex gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-card ${className}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white">
        <Download className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1 pr-6">
        <p className="text-sm font-semibold tracking-tight">
          {mode === 'ios' ? 'Instale a Caixinha no iPhone' : 'Instale a Caixinha no celular'}
        </p>
        {mode === 'ios' ? (
          <p className="mt-1 text-sm leading-relaxed text-zinc-500">
            No Safari, toque em{' '}
            <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
              <Share className="h-3.5 w-3.5" aria-hidden /> Compartilhar
            </span>{' '}
            e depois em{' '}
            <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
              <SquarePlus className="h-3.5 w-3.5" aria-hidden /> Adicionar à Tela de Início
            </span>
            .
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-zinc-500">
              Abra direto da tela inicial, em tela cheia, sem passar pelo navegador.
            </p>
            <Button size="sm" className="mt-3" icon={Download} onClick={() => install()}>
              Instalar app
            </Button>
          </>
        )}
      </div>
      {variant === 'banner' && (
        <button
          type="button"
          onClick={close}
          aria-label="Fechar aviso de instalar"
          className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </section>
  )
}
