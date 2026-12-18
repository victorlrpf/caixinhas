import {
  forwardRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  ChevronLeft,
  CircleAlert,
  Loader2,
  PiggyBank,
  type LucideIcon,
} from 'lucide-react'
import { errorMessage } from '@/lib/errors'
import { colorOf, iconOf } from '@/lib/colors'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'soft'
type Size = 'md' | 'lg' | 'sm'

const variants: Record<Variant, string> = {
  primary:
    'bg-zinc-900 text-white shadow-sm hover:bg-zinc-800 active:bg-zinc-950 disabled:bg-zinc-300',
  secondary:
    'bg-white text-zinc-900 border border-zinc-200 shadow-card hover:bg-zinc-50 disabled:text-zinc-400',
  danger: 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 disabled:text-rose-300',
  ghost: 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 disabled:text-zinc-400',
  soft: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:text-emerald-300',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-[15px]',
}

// eslint-disable-next-line react-refresh/only-export-components
export function buttonClass(variant: Variant = 'primary', full = false, size: Size = 'md') {
  return `inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${
    variants[variant]
  } ${sizes[size]} ${full ? 'w-full' : ''}`
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  full?: boolean
  loading?: boolean
  icon?: LucideIcon
}

export function Button({
  variant = 'primary',
  size = 'md',
  full,
  loading,
  icon: Icon,
  children,
  disabled,
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`${buttonClass(variant, full, size)} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : Icon ? (
        <Icon className="h-4 w-4" />
      ) : null}
      {children}
    </button>
  )
}

export function LinkButton({
  to,
  variant = 'primary',
  size = 'md',
  full,
  icon: Icon,
  children,
}: {
  to: string
  variant?: Variant
  size?: Size
  full?: boolean
  icon?: LucideIcon
  children: ReactNode
}) {
  return (
    <Link to={to} className={buttonClass(variant, full, size)}>
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </Link>
  )
}

export function Loading({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-zinc-400" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> <span className="text-sm">{label}</span>
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-zinc-200/70 ${className}`} />
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div
      className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
      role="alert"
    >
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p>{errorMessage(error)}</p>
        {onRetry && (
          <button className="mt-1 font-medium underline underline-offset-2" onClick={onRetry}>
            Tentar de novo
          </button>
        )}
      </div>
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card ${className}`}>
      {children}
    </div>
  )
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
      {action}
    </div>
  )
}

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-sm font-medium text-emerald-700 hover:text-emerald-800">
      {children}
    </Link>
  )
}

export function Field({
  label,
  error,
  hint,
  children,
  htmlFor,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-zinc-700">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-zinc-500">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}

const inputBase =
  'block w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 text-[15px] text-zinc-900 placeholder:text-zinc-400 transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:opacity-60'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...rest }, ref) {
    return <input ref={ref} className={`${inputBase} h-12 ${className}`} {...rest} />
  },
)

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function TextArea({ className = '', ...rest }, ref) {
  return <textarea ref={ref} className={`${inputBase} py-3 ${className}`} rows={3} {...rest} />
})

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = '', children, ...rest }, ref) {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={`${inputBase} h-12 appearance-none pr-10 ${className}`}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      </div>
    )
  },
)

export function PageHeader({
  title,
  subtitle,
  back,
  action,
}: {
  title: string
  subtitle?: string
  back?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-5 flex items-center gap-3">
      {back && (
        <Link
          to={back}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-card hover:bg-zinc-50"
          aria-label="Voltar"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="truncate text-sm text-zinc-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Avatar({
  name,
  url,
  size = 40,
}: {
  name?: string | null
  url?: string | null
  size?: number
}) {
  const initials = (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className="shrink-0 rounded-full object-cover ring-2 ring-white"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-100 font-semibold text-zinc-600 ring-2 ring-white"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials || '?'}
    </span>
  )
}

export function GroupIcon({
  icon,
  color,
  size = 'md',
}: {
  icon: string | null | undefined
  color: string | null | undefined
  size?: 'sm' | 'md' | 'lg'
}) {
  const Icon = iconOf(icon)
  const c = colorOf(color)
  const box =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl'
      : size === 'sm'
        ? 'h-9 w-9 rounded-lg'
        : 'h-11 w-11 rounded-xl'
  const ic = size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'
  return (
    <span className={`flex shrink-0 items-center justify-center ${box} ${c.soft}`} aria-hidden>
      <Icon className={ic} strokeWidth={2} />
    </span>
  )
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-sm">
        <PiggyBank className="h-[18px] w-[18px]" strokeWidth={2.2} />
      </span>
      {!compact && <span className="text-[17px] font-semibold tracking-tight">Caixinha</span>}
    </span>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon
  title: string
  text?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500">
        <Icon className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-[15px] font-semibold">{title}</h2>
      {text && <p className="mt-1 max-w-xs text-sm text-zinc-500">{text}</p>}
      {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
    </div>
  )
}

export function Notice({
  tone = 'info',
  icon: Icon,
  children,
}: {
  tone?: 'info' | 'warning' | 'success'
  icon?: LucideIcon
  children: ReactNode
}) {
  const tones = {
    info: 'bg-zinc-100 text-zinc-700',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200',
    success: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  }
  return (
    <div className={`flex gap-3 rounded-xl p-3.5 text-sm ${tones[tone]}`}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" />}
      <div>{children}</div>
    </div>
  )
}
