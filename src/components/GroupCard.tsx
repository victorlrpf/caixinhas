import { Link } from 'react-router-dom'
import { ChevronRight, Users } from 'lucide-react'
import type { GroupWithProgress } from '@/lib/api/groups'
import { colorOf } from '@/lib/colors'
import { formatCents } from '@/lib/format'
import { ProgressBar } from './ProgressBar'
import { GroupIcon } from './ui'

export function GroupCard({ group }: { group: GroupWithProgress }) {
  const c = colorOf(group.color)
  const percent = Number(group.progress?.percent ?? 0)
  const members = group.progress?.members_count ?? 1
  return (
    <Link
      to={`/caixinhas/${group.id}`}
      className="group block rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-float"
    >
      <div className="flex items-center gap-3">
        <GroupIcon icon={group.icon} color={group.color} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold tracking-tight">{group.name}</p>
          <p className="flex items-center gap-1 text-xs text-zinc-500">
            <Users className="h-3.5 w-3.5" />
            {members} {members === 1 ? 'pessoa' : 'pessoas'}
            {group.archived_at ? ' · arquivada' : ''}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-zinc-500" />
      </div>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="num text-lg font-semibold tracking-tight">
            {formatCents(group.progress?.total_cents)}
          </p>
          <p className="num text-xs text-zinc-500">de {formatCents(group.goal_cents)}</p>
        </div>
        <span className={`num text-sm font-semibold ${c.text}`}>{Math.round(percent)}%</span>
      </div>
      <div className="mt-2.5">
        <ProgressBar percent={percent} barClass={c.bar} height="h-1.5" />
      </div>
    </Link>
  )
}
