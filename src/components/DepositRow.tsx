import { Link } from 'react-router-dom'
import type { DepositWithAuthor } from '@/lib/api/deposits'
import { formatCents, formatDay } from '@/lib/format'
import { Avatar } from './ui'

export function DepositRow({ deposit, groupId }: { deposit: DepositWithAuthor; groupId: string }) {
  return (
    <Link
      to={`/caixinhas/${groupId}/depositos/${deposit.id}`}
      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-zinc-50"
    >
      <Avatar name={deposit.author?.full_name} url={deposit.author?.avatar_url} size={38} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {deposit.author?.full_name ?? 'Ex-participante'}
        </p>
        <p className="truncate text-xs text-zinc-500">
          {deposit.institution} · {formatDay(deposit.deposited_on, "d 'de' MMM")}
        </p>
      </div>
      <span className="num text-sm font-semibold text-emerald-600">
        +{formatCents(deposit.amount_cents)}
      </span>
    </Link>
  )
}
