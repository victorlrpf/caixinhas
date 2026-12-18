import { describe, expect, it } from 'vitest'
import {
  axisMonthLabel,
  buildEvolution,
  forecastGoal,
  forecastText,
  formatCompactCents,
  monthsBetween,
  shiftMonth,
  type MonthlyTotalRow,
} from './evolution'

const row = (month: string, deposited: number, withdrawn = 0): MonthlyTotalRow => ({
  month: `${month}-01`,
  deposited_cents: deposited,
  withdrawn_cents: withdrawn,
})
const plain = (s: string) => s.replace(/\s/g, ' ')

describe('meses', () => {
  it('soma e conta meses atravessando o ano', () => {
    expect(shiftMonth('2026-11', 3)).toBe('2027-02')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
    expect(monthsBetween('2026-12', '2027-03')).toBe(3)
    expect(monthsBetween('2027-03', '2026-12')).toBe(-3)
  })
})

describe('buildEvolution', () => {
  it('sem movimentos devolve lista vazia', () => {
    expect(buildEvolution([], '2026-12')).toEqual([])
    expect(
      buildEvolution([{ month: null, deposited_cents: 1, withdrawn_cents: 0 }], '2026-12'),
    ).toEqual([])
  })

  it('acumula o total e preenche os meses sem movimento até o mês atual', () => {
    const pts = buildEvolution([row('2026-09', 10000), row('2026-11', 5000, 2000)], '2026-12')
    expect(pts.map((p) => [p.month, p.net, p.total])).toEqual([
      ['2026-09', 10000, 10000],
      ['2026-10', 0, 10000],
      ['2026-11', 3000, 13000],
      ['2026-12', 0, 13000],
    ])
  })

  it('junta linhas repetidas do mesmo mês e aceita ordem qualquer', () => {
    const pts = buildEvolution(
      [row('2026-12', 1000), row('2026-11', 500), row('2026-12', 0, 300)],
      '2026-12',
    )
    expect(pts).toEqual([
      { month: '2026-11', deposited: 500, withdrawn: 0, net: 500, total: 500 },
      { month: '2026-12', deposited: 1000, withdrawn: 300, net: 700, total: 1200 },
    ])
  })

  it('não corta um mês que esteja depois do mês atual', () => {
    const pts = buildEvolution([row('2027-01', 1000)], '2026-12')
    expect(pts.map((p) => p.month)).toEqual(['2027-01'])
  })
})

describe('forecastGoal', () => {
  it('sem pontos não há previsão', () => {
    expect(forecastGoal([], 1000)).toEqual({ status: 'no-data' })
  })

  it('com a meta batida diz o mês em que o total chegou nela e não caiu mais', () => {
    const pts = buildEvolution(
      [
        row('2026-08', 60000),
        row('2026-09', 50000),
        row('2026-10', 0, 30000),
        row('2026-11', 40000),
      ],
      '2026-12',
    )
    // ago 600, set 1100 (passou), out 800 (caiu), nov 1200 (passou de novo)
    expect(forecastGoal(pts, 100000)).toEqual({ status: 'reached', month: '2026-11' })
  })

  it('prevê pelo ritmo médio dos últimos meses', () => {
    const pts = buildEvolution(
      [row('2026-10', 10000), row('2026-11', 10000), row('2026-12', 10000)],
      '2026-12',
    )
    const f = forecastGoal(pts, 100000)
    expect(f).toMatchObject({
      status: 'on-track',
      perMonth: 10000,
      basedOnMonths: 3,
      monthsAhead: 7,
      month: '2027-07',
      vsTarget: null,
    })
  })

  it('usa no máximo os últimos 6 meses (janela)', () => {
    const rows = [row('2026-01', 500000)]
    for (let m = 2; m <= 12; m++) rows.push(row(`2026-${String(m).padStart(2, '0')}`, 1000))
    const f = forecastGoal(buildEvolution(rows, '2026-12'), 600000)
    expect(f).toMatchObject({ status: 'on-track', perMonth: 1000, basedOnMonths: 6 })
  })

  it('compara com a data-alvo', () => {
    const pts = buildEvolution([row('2026-11', 20000), row('2026-12', 20000)], '2026-12')
    const before = forecastGoal(pts, 100000, '2027-06-30')
    const after = forecastGoal(pts, 100000, '2027-01-15')
    expect(before).toMatchObject({ month: '2027-03', vsTarget: { monthsDiff: -3 } })
    expect(after).toMatchObject({ month: '2027-03', vsTarget: { monthsDiff: 2 } })
  })

  it('sem crescimento não prevê', () => {
    const pts = buildEvolution([row('2026-11', 20000), row('2026-12', 0, 20000)], '2026-12')
    expect(forecastGoal(pts, 100000)).toEqual({ status: 'no-pace', basedOnMonths: 2 })
  })

  it('ritmo lento demais vira "longe demais"', () => {
    const pts = buildEvolution([row('2026-12', 1)], '2026-12')
    expect(forecastGoal(pts, 100000000)).toMatchObject({ status: 'too-far', perMonth: 1 })
  })
})

describe('textos', () => {
  it('valor curto para o rótulo da meta', () => {
    expect(plain(formatCompactCents(100000))).toBe('R$ 1 mil')
    expect(plain(formatCompactCents(150000))).toBe('R$ 1,5 mil')
  })

  it('rótulo do mês no eixo', () => {
    expect(axisMonthLabel('2026-12', false)).toBe('dez')
    expect(axisMonthLabel('2027-01', true)).toBe('jan 27')
  })

  it('frase da previsão para cada situação', () => {
    expect(forecastText({ status: 'no-data' })).toBe('')
    expect(forecastText({ status: 'reached', month: '2026-11' })).toBe(
      'Meta batida em novembro de 2026.',
    )
    expect(forecastText({ status: 'no-pace', basedOnMonths: 3 })).toContain(
      'ainda não dá para prever',
    )
    expect(plain(forecastText({ status: 'too-far', perMonth: 100, basedOnMonths: 2 }))).toBe(
      'No ritmo atual (R$ 1,00 por mês), a meta levaria mais de 50 anos.',
    )
    expect(
      plain(
        forecastText({
          status: 'on-track',
          month: '2027-03',
          monthsAhead: 3,
          perMonth: 20000,
          basedOnMonths: 2,
          vsTarget: { monthsDiff: 2 },
        }),
      ),
    ).toBe(
      'No ritmo dos últimos 2 meses (R$ 200,00 por mês), a meta chega em março de 2027. Isso é 2 meses depois da data-alvo.',
    )
    expect(
      plain(
        forecastText({
          status: 'on-track',
          month: '2026-12',
          monthsAhead: 0,
          perMonth: 20000,
          basedOnMonths: 1,
          vsTarget: { monthsDiff: -1 },
        }),
      ),
    ).toBe(
      'No ritmo deste mês (R$ 200,00), a meta chega ainda este mês. Dá tempo antes da data-alvo. A previsão fica mais certa com mais meses de depósitos.',
    )
  })
})
