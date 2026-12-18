import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { monthlyPace } from './progress'

describe('monthlyPace (quanto guardar por mês até a data-alvo)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // 18/12/2026 ao meio-dia em Brasília
    vi.setSystemTime(new Date('2026-12-18T15:00:00Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('não calcula nada sem data-alvo', () => {
    expect(monthlyPace(100000, null, 3)).toBeNull()
  })

  it('não calcula nada quando a meta já foi batida', () => {
    expect(monthlyPace(0, '2027-06-30', 3)).toBeNull()
    expect(monthlyPace(-500, '2027-06-30', 3)).toBeNull()
  })

  it('avisa quando a data-alvo já passou', () => {
    expect(monthlyPace(100000, '2026-12-17', 2)).toEqual({ overdue: true })
    expect(monthlyPace(100000, '2025-01-01', 2)).toEqual({ overdue: true })
  })

  it('conta o mês atual como um dos meses', () => {
    // dezembro a maio = 6 meses
    expect(monthlyPace(600000, '2027-05-31', 2)).toEqual({
      overdue: false,
      months: 6,
      perMonth: 100000,
      perPerson: 50000,
    })
  })

  it('data-alvo hoje ou ainda neste mês conta como 1 mês', () => {
    expect(monthlyPace(30000, '2026-12-18', 1)).toMatchObject({ months: 1, perMonth: 30000 })
    expect(monthlyPace(30000, '2026-12-31', 1)).toMatchObject({ months: 1, perMonth: 30000 })
  })

  it('arredonda para cima, para não faltar centavo no fim', () => {
    // R$ 1.000,00 em 3 meses = 333,333... por mês; dividido por 2 pessoas
    const pace = monthlyPace(100000, '2027-02-28', 2)
    expect(pace).toMatchObject({ months: 3, perMonth: 33334, perPerson: 16667 })
    if (pace && !pace.overdue) expect(pace.perMonth * pace.months).toBeGreaterThanOrEqual(100000)
  })

  it('trata 0 participantes como 1', () => {
    expect(monthlyPace(10000, '2026-12-31', 0)).toMatchObject({ perPerson: 10000 })
  })

  it('usa o dia de Brasília perto da meia-noite', () => {
    // 01:00 UTC do dia 1º de janeiro ainda é 31 de dezembro em Brasília
    vi.setSystemTime(new Date('2027-01-01T01:00:00Z'))
    expect(monthlyPace(10000, '2026-12-31', 1)).toMatchObject({ overdue: false, months: 1 })
  })
})
