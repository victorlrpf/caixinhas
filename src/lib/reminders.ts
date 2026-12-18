import { formatMonth } from './format'

/** Uma linha da view my_deposit_reminders (situação do lembrete deste mês para quem está logado) */
export type ReminderRow = {
  group_id: string | null
  group_name: string | null
  reminder_day: number | null
  month: string | null // "yyyy-mm-01"
  due_on: string | null // "yyyy-mm-dd"
  deposited_this_month: boolean | null
  goal_reached: boolean | null
}

/** Dias que o select do formulário oferece */
export const REMINDER_DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

/** Dia do lembrete num mês: o dia escolhido, ou o último dia do mês se ele for mais curto */
export function reminderDueOn(day: number, month: string): string {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${month.slice(0, 7)}-${String(Math.min(day, last)).padStart(2, '0')}`
}

/** Falta o depósito deste mês: já passou do dia, a pessoa não depositou e a meta não foi batida */
export function isReminderPending(r: ReminderRow, today: string): boolean {
  return (
    !!r.due_on &&
    !r.deposited_this_month &&
    !r.goal_reached &&
    r.due_on <= today &&
    (r.month ?? '').slice(0, 7) === today.slice(0, 7)
  )
}

/** "dezembro" a partir de "2026-12-01" */
export function monthNameOf(month: string): string {
  return formatMonth(month.slice(0, 7) + '-01')
    .split(' ')[0]
    .toLowerCase()
}

/** Frase do aviso no app para um lembrete pendente */
export function reminderMessage(r: ReminderRow, today: string): string {
  const month = monthNameOf(r.month ?? today)
  const day = Number((r.due_on ?? today).slice(8, 10))
  return r.due_on === today
    ? `Hoje é o dia combinado para depositar. Você ainda não registrou depósito em ${month}.`
    : `Você ainda não registrou depósito em ${month}. O dia combinado era ${day}.`
}

/** Texto curto do lembrete da caixinha: "Lembrete todo dia 10" */
export function reminderDayLabel(day: number | null | undefined): string {
  if (!day) return 'Sem lembrete'
  return day >= 29
    ? `Lembrete todo dia ${day} (ou o último dia do mês)`
    : `Lembrete todo dia ${day}`
}
