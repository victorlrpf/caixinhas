import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { movementPath, type Movement } from '@/lib/movements'
import { formatCents, formatDay } from '@/lib/format'
import { Avatar } from './ui'

/** Linha de depósito (verde, +) ou retirada (vermelha, −) */
export function MovementRow({ movement: m, groupId }: { movement: Movement; groupId: string }) {
  const isDeposit = m.kind === 'deposit'
  const Badge = isDeposit ? ArrowDownLeft : ArrowUpRight
  return (
    <Link
      to={movementPath(groupId, m)}
      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-zinc-50"
    >
      <span className="relative">
        <Avatar name={m.author?.full_name} url={m.author?.avatar_url} size={38} />
        <span
          className={`absolute -right-1 -bottom-1 flex h-[18px] w-[18px] items-center justify-center rounded-full ring-2 ring-white ${
            isDeposit ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
          }`}
          aria-hidden
        >
          <Badge className="h-3 w-3" strokeWidth={2.5} />
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {m.author?.full_name ?? 'Ex-participante'}
          <span className="font-normal text-zinc-400">
            {' '}
            · {isDeposit ? 'depósito' : 'retirada'}
          </span>
        </p>
        <p className="truncate text-xs text-zinc-500">
          {m.institution} · {formatDay(m.day, "d 'de' MMM")}
          {!isDeposit && m.note ? ` · ${m.note}` : ''}
        </p>
      </div>
      <span
        className={`num text-sm font-semibold ${isDeposit ? 'text-emerald-600' : 'text-rose-600'}`}
      >
        {isDeposit ? '+' : '−'}
        {formatCents(m.amount_cents)}
      </span>
    </Link>
  )
}
