import { Link } from 'react-router-dom'
import { Bell, BellRing, ChevronRight } from 'lucide-react'
import { Card, Notice, SectionTitle } from './ui'
import { useMyReminders } from '@/hooks/useReminders'
import { monthNameOf, reminderDayLabel, reminderMessage } from '@/lib/reminders'

/** Aviso na página da caixinha: falta o depósito deste mês, ou o dia do lembrete */
export function GroupReminder({
  groupId,
  reminderDay,
  archived,
}: {
  groupId: string
  reminderDay: number | null
  archived: boolean
}) {
  const { data, pending, today } = useMyReminders()
  if (!reminderDay || archived) return null
  const mine = pending.find((r) => r.group_id === groupId)
  if (mine) {
    return (
      <Notice tone="warning" icon={BellRing}>
        <p>{reminderMessage(mine, today)}</p>
        <Link
          to={`/caixinhas/${groupId}/depositar`}
          className="mt-1 inline-block font-medium underline underline-offset-2"
        >
          Registrar depósito
        </Link>
      </Notice>
    )
  }
  const row = data?.find((r) => r.group_id === groupId)
  return (
    <p className="flex items-center gap-1.5 px-1 text-sm text-zinc-500">
      <Bell className="h-4 w-4" />
      {reminderDayLabel(reminderDay)}
      {row?.deposited_this_month && row.month
        ? ` · você já depositou em ${monthNameOf(row.month)}`
        : ''}
    </p>
  )
}

/** Lista na tela inicial com as caixinhas em que falta o depósito deste mês */
export function PendingReminders() {
  const { pending, today } = useMyReminders()
  if (pending.length === 0) return null
  return (
    <Card className="mb-5 border-amber-200 bg-amber-50/60">
      <SectionTitle title="Falta seu depósito deste mês" />
      <ul className="-mx-1 divide-y divide-amber-100">
        {pending.map((r) => (
          <li key={r.group_id}>
            <Link
              to={`/caixinhas/${r.group_id}/depositar`}
              className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-amber-100/50"
            >
              <BellRing className="h-4 w-4 shrink-0 text-amber-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900">{r.group_name}</p>
                <p className="text-xs text-zinc-600">{reminderMessage(r, today)}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
