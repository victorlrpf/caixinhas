import { Link } from 'react-router-dom'
import type { DepositWithAuthor } from '@/lib/api/deposits'
import { formatCents, formatDay } from '@/lib/format'
import { Avatar } from './ui'

export function DepositRow({ deposit, groupId }: { deposit: DepositWithAuthor; groupId: string }) {
  return (
    <Link
      to={`/caixinhas/${groupId}/depositos/${deposit.id}`}
      className="flex items-center gap-3 py-3 hover:bg-slate-50"
    >
      <Avatar name={deposit.author?.full_name} url={deposit.author?.avatar_url} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {deposit.author?.full_name ?? 'Ex-participante'}
        </p>
        <p className="truncate text-xs text-slate-500">
          {deposit.institution} · {formatDay(deposit.deposited_on, "d 'de' MMM")}
        </p>
      </div>
      <span className="text-sm font-semibold text-emerald-700">
        + {formatCents(deposit.amount_cents)}
      </span>
    </Link>
  )
}
