import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Formata centavos como reais: 123456 -> "R$ 1.234,56" */
export function formatCents(cents: number | null | undefined): string {
  return brl.format((cents ?? 0) / 100)
}

/** Quantos dígitos o campo de valor aceita: 13 dígitos = até R$ 99.999.999.999,99 */
export const MAX_AMOUNT_DIGITS = 13

/** Converte "1.234,56" ou "R$ 1.234,56" em centavos. Devolve null se inválido. */
export function parseBRLToCents(input: string): number | null {
  const digits = input.replace(/\D/g, '')
  if (!digits) return null
  const cents = Number.parseInt(digits, 10)
  // acima disso o JavaScript arredonda o número e o valor salvo sairia diferente do digitado
  return Number.isSafeInteger(cents) ? cents : null
}

/** Máscara de digitação: "123456" -> "1.234,56". Dígitos além do limite são ignorados. */
export function maskBRL(input: string): string {
  const cents = parseBRLToCents(input.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS))
  if (cents === null) return ''
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatDay(isoDate: string, pattern = "d 'de' MMM 'de' yyyy"): string {
  return format(parseISO(isoDate), pattern, { locale: ptBR })
}

export function formatMonth(isoDate: string): string {
  const s = format(parseISO(isoDate), "MMMM 'de' yyyy", { locale: ptBR })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Data de hoje no horário de Brasília, no formato yyyy-mm-dd */
export function todayInBrasilia(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/** Primeiro dia do mês e primeiro dia do mês seguinte: "2026-12" -> ["2026-12-01", "2027-01-01"] */
export function monthRange(month: string): [start: string, next: string] {
  const [y, m] = month.split('-').map(Number)
  const start = `${month}-01`
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
  return [start, next]
}
