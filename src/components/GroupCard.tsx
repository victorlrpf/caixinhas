import { Link } from 'react-router-dom'
import type { GroupWithProgress } from '@/lib/api/groups'
import { colorOf } from '@/lib/colors'
import { formatCents } from '@/lib/format'
import { ProgressBar } from './ProgressBar'

export function GroupCard({ group }: { group: GroupWithProgress }) {
  const c = colorOf(group.color)
  const percent = Number(group.progress?.percent ?? 0)
  const members = group.progress?.members_count ?? 1
  return (
    <Link
      to={`/caixinhas/${group.id}`}
      className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${c.soft}`}
          aria-hidden
        >
          {group.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{group.name}</p>
          <p className="text-xs text-slate-500">
            {members} {members === 1 ? 'pessoa' : 'pessoas'}
            {group.archived_at ? ' · arquivada' : ''}
          </p>
        </div>
        <span className={`text-sm font-bold ${c.text}`}>{Math.round(percent)}%</span>
      </div>
      <div className="mt-3">
        <ProgressBar percent={percent} barClass={c.bar} height="h-2" />
      </div>
      <p className="mt-2 text-sm text-slate-600">
        <strong className="text-slate-900">{formatCents(group.progress?.total_cents)}</strong> de{' '}
        {formatCents(group.goal_cents)}
      </p>
    </Link>
  )
}
