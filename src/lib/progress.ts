import { differenceInCalendarMonths, parseISO } from 'date-fns'
import { todayInBrasilia } from './format'

/** Quanto falta guardar por mês até a data-alvo (total e por pessoa). */
export function monthlyPace(remainingCents: number, targetDate: string | null, members: number) {
  if (!targetDate || remainingCents <= 0) return null
  const today = parseISO(todayInBrasilia())
  const target = parseISO(targetDate)
  if (target < today) return { overdue: true as const }
  // conta o mês atual como um dos meses disponíveis
  const months = Math.max(1, differenceInCalendarMonths(target, today) + 1)
  const perMonth = Math.ceil(remainingCents / months)
  const perPerson = Math.ceil(perMonth / Math.max(1, members))
  return { overdue: false as const, months, perMonth, perPerson }
}
