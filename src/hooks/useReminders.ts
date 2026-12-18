import { useQuery } from '@tanstack/react-query'
import { listMyReminders } from '@/lib/api/reminders'
import { isReminderPending } from '@/lib/reminders'
import { todayInBrasilia } from '@/lib/format'

/** Lembretes deste mês de quem está logado, e quais estão pendentes hoje */
export function useMyReminders() {
  const query = useQuery({ queryKey: ['reminders'], queryFn: listMyReminders })
  const today = todayInBrasilia()
  const pending = (query.data ?? []).filter((r) => isReminderPending(r, today))
  return { ...query, today, pending }
}
