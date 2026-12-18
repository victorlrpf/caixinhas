import {
  forwardRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Link } from 'react-router-dom'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

const variants: Record<Variant, string> = {
  primary: 'bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-emerald-300',
  secondary:
    'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-300',
  ghost: 'text-emerald-700 hover:bg-emerald-50 disabled:text-slate-400',
}

export function buttonClass(variant: Variant = 'primary', full = false) {
  return `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
    variants[variant]
  } ${full ? 'w-full' : ''}`
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  full?: boolean
  loading?: boolean
}

export function Button({
  variant = 'primary',
  full,
  loading,
  children,
  disabled,
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`${buttonClass(variant, full)} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  )
}

export function LinkButton({
  to,
  variant = 'primary',
  full,
  children,
}: {
  to: string
  variant?: Variant
  full?: boolean
  children: ReactNode
}) {
  return (
    <Link to={to} className={buttonClass(variant, full)}>
      {children}
    </Link>
  )
}

export function Spinner({ small }: { small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${
        small ? 'h-4 w-4' : 'h-6 w-6'
      }`}
    />
  )
}

export function Loading({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-slate-500" role="status">
      <Spinner /> <span className="text-sm">{label}</span>
    </div>
  )
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div
      className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
      role="alert"
    >
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <button className="mt-2 font-semibold underline" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      {children}
    </div>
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
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  )
}

const inputBase =
  'block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none disabled:bg-slate-100'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...rest }, ref) {
    return <input ref={ref} className={`${inputBase} ${className}`} {...rest} />
  },
)

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function TextArea({ className = '', ...rest }, ref) {
  return <textarea ref={ref} className={`${inputBase} ${className}`} rows={3} {...rest} />
})

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = '', children, ...rest }, ref) {
    return (
      <select ref={ref} className={`${inputBase} ${className}`} {...rest}>
        {children}
      </select>
    )
  },
)

export function PageHeader({
  title,
  back,
  action,
}: {
  title: string
  back?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-4 flex items-center gap-2">
      {back && (
        <Link
          to={back}
          className="-ml-2 rounded-full p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Voltar"
        >
          ←
        </Link>
      )}
      <h1 className="flex-1 text-xl font-bold">{title}</h1>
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
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      aria-hidden
      className="inline-flex items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-800"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials || '?'}
    </span>
  )
}

export function EmptyState({
  emoji,
  title,
  text,
  action,
}: {
  emoji: string
  title: string
  text?: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <div className="text-4xl" aria-hidden>
        {emoji}
      </div>
      <h2 className="mt-3 text-base font-semibold">{title}</h2>
      {text && <p className="mt-1 text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Traduz erros comuns do Supabase para português */
export function errorMessage(error: unknown): string {
  const msg =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : 'Algo deu errado.'
  const map: Record<string, string> = {
    'Invalid login credentials': 'E-mail ou senha incorretos.',
    'Email not confirmed': 'Confirme seu e-mail pelo link que enviamos antes de entrar.',
    'User already registered': 'Já existe uma conta com esse e-mail.',
    'Failed to fetch': 'Sem conexão com o servidor. Confira sua internet.',
    'New password should be different from the old password.':
      'A nova senha precisa ser diferente da atual.',
  }
  for (const [k, v] of Object.entries(map)) if (msg.includes(k)) return v
  if (/rate limit/i.test(msg))
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
  if (/Password should be at least/i.test(msg))
    return 'A senha precisa ter pelo menos 6 caracteres.'
  if (/row-level security/i.test(msg)) return 'Você não tem permissão para fazer isso.'
  return msg
}
