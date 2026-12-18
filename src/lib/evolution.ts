import { addMonths, differenceInCalendarMonths, format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { formatCents, formatMonth } from './format'

/** Uma linha da view group_monthly_totals: quanto entrou e saiu num mês */
export type MonthlyTotalRow = {
  month: string | null // "yyyy-mm-01"
  deposited_cents: number | null
  withdrawn_cents: number | null
}

/** Um mês do gráfico: o saldo do mês e o total acumulado no fim dele */
export type EvolutionPoint = {
  month: string // "yyyy-mm"
  deposited: number
  withdrawn: number
  net: number
  total: number
}

/** "2026-12-01" ou "2026-12" -> "2026-12" */
export function monthKey(day: string): string {
  return day.slice(0, 7)
}

/** Soma meses a "yyyy-mm" */
export function shiftMonth(month: string, months: number): string {
  return format(addMonths(parseISO(`${month}-01`), months), 'yyyy-MM')
}

/** Quantos meses de "from" até "to" (to - from) */
export function monthsBetween(from: string, to: string): number {
  return differenceInCalendarMonths(parseISO(`${to}-01`), parseISO(`${from}-01`))
}

/**
 * Monta a série mês a mês, do primeiro movimento até o mês atual, com os meses sem
 * movimento preenchidos (total repetido). Sem movimentos, devolve lista vazia.
 */
export function buildEvolution(rows: MonthlyTotalRow[], currentMonth: string): EvolutionPoint[] {
  const byMonth = new Map<string, { deposited: number; withdrawn: number }>()
  for (const r of rows) {
    if (!r.month) continue
    const key = monthKey(r.month)
    const prev = byMonth.get(key) ?? { deposited: 0, withdrawn: 0 }
    byMonth.set(key, {
      deposited: prev.deposited + (r.deposited_cents ?? 0),
      withdrawn: prev.withdrawn + (r.withdrawn_cents ?? 0),
    })
  }
  if (byMonth.size === 0) return []

  const months = [...byMonth.keys()].sort()
  const first = months[0]
  const last = months[months.length - 1] > currentMonth ? months[months.length - 1] : currentMonth

  const points: EvolutionPoint[] = []
  let total = 0
  for (let m = first; m <= last; m = shiftMonth(m, 1)) {
    const v = byMonth.get(m) ?? { deposited: 0, withdrawn: 0 }
    const net = v.deposited - v.withdrawn
    total += net
    points.push({ month: m, deposited: v.deposited, withdrawn: v.withdrawn, net, total })
  }
  return points
}

/** Até 50 anos de previsão; mais que isso a gente diz que está longe demais */
export const MAX_FORECAST_MONTHS = 600

export type GoalForecast =
  | { status: 'no-data' }
  | { status: 'reached'; month: string }
  | { status: 'no-pace'; basedOnMonths: number }
  | { status: 'too-far'; perMonth: number; basedOnMonths: number }
  | {
      status: 'on-track'
      /** mês em que a meta deve ser batida, "yyyy-mm" */
      month: string
      /** quantos meses depois do mês atual */
      monthsAhead: number
      /** ritmo médio usado na conta, em centavos por mês */
      perMonth: number
      /** quantos meses entraram na média */
      basedOnMonths: number
      /** comparação com a data-alvo, quando houver */
      vsTarget: { monthsDiff: number } | null
    }

/**
 * Previsão de quando a meta será batida, pelo ritmo médio dos últimos meses (até `window`
 * meses, contando o atual). O ritmo é o quanto o total cresceu nesse período dividido pelo
 * número de meses. Se o total já passou da meta, diz em que mês isso aconteceu.
 */
export function forecastGoal(
  points: EvolutionPoint[],
  goalCents: number,
  targetDate: string | null = null,
  window = 6,
): GoalForecast {
  if (points.length === 0) return { status: 'no-data' }
  const last = points[points.length - 1]

  if (last.total >= goalCents) {
    // o mês em que o total chegou na meta e não caiu mais abaixo dela
    let i = points.length - 1
    while (i > 0 && points[i - 1].total >= goalCents) i--
    return { status: 'reached', month: points[i].month }
  }

  const n = Math.min(window, points.length)
  const before = points.length - n - 1 >= 0 ? points[points.length - n - 1].total : 0
  const perMonth = (last.total - before) / n
  if (perMonth <= 0) return { status: 'no-pace', basedOnMonths: n }

  const monthsAhead = Math.ceil((goalCents - last.total) / perMonth)
  const rounded = Math.round(perMonth)
  if (monthsAhead > MAX_FORECAST_MONTHS) {
    return { status: 'too-far', perMonth: rounded, basedOnMonths: n }
  }
  const month = shiftMonth(last.month, monthsAhead)
  const vsTarget = targetDate ? { monthsDiff: monthsBetween(monthKey(targetDate), month) } : null
  return { status: 'on-track', month, monthsAhead, perMonth: rounded, basedOnMonths: n, vsTarget }
}

const compact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
  trailingZeroDisplay: 'stripIfInteger',
})

/** "R$ 1,5 mil" */
export function formatCompactCents(cents: number): string {
  return compact.format(cents / 100)
}

/** Rótulo curto do mês no eixo: "dez", e "jan 27" na virada do ano ou no primeiro rótulo */
export function axisMonthLabel(month: string, withYear: boolean): string {
  const d = parseISO(`${month}-01`)
  const m = format(d, 'MMM', { locale: ptBR }).replace('.', '')
  return withYear ? `${m} ${format(d, 'yy')}` : m
}

const monthName = (m: string) => formatMonth(`${m}-01`).toLowerCase()
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Frase da previsão que vai embaixo do gráfico */
export function forecastText(f: GoalForecast): string {
  switch (f.status) {
    case 'no-data':
      return ''
    case 'reached':
      return `Meta batida em ${monthName(f.month)}.`
    case 'no-pace':
      return 'O total não cresceu nos últimos meses, então ainda não dá para prever quando a meta chega.'
    case 'too-far':
      return `No ritmo atual (${formatCents(f.perMonth)} por mês), a meta levaria mais de 50 anos.`
    case 'on-track': {
      const base =
        f.basedOnMonths === 1
          ? `No ritmo deste mês (${formatCents(f.perMonth)})`
          : `No ritmo dos últimos ${f.basedOnMonths} meses (${formatCents(f.perMonth)} por mês)`
      const when =
        f.monthsAhead === 0
          ? 'a meta chega ainda este mês'
          : `a meta chega em ${monthName(f.month)}`
      let target = ''
      if (f.vsTarget) {
        const d = f.vsTarget.monthsDiff
        target =
          d <= 0
            ? ' Dá tempo antes da data-alvo.'
            : ` Isso é ${plural(d, 'mês', 'meses')} depois da data-alvo.`
      }
      const caveat =
        f.basedOnMonths === 1 ? ' A previsão fica mais certa com mais meses de depósitos.' : ''
      return `${base}, ${when}.${target}${caveat}`
    }
  }
}
