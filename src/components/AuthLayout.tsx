import type { ReactNode } from 'react'
import { PiggyBank } from 'lucide-react'
import { InstallBanner } from './InstallBanner'

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-br from-emerald-200/60 via-teal-100/40 to-transparent blur-3xl"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-lg shadow-emerald-600/20">
            <PiggyBank className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-zinc-500">{subtitle}</p>}
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white/90 p-6 shadow-float backdrop-blur">
          {children}
        </div>
        <InstallBanner className="mt-4" />
        <p className="mt-6 text-center text-xs text-zinc-400">
          Caixinha · guarde dinheiro em grupo
        </p>
      </div>
    </div>
  )
}
