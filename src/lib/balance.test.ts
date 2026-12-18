import { describe, expect, it } from 'vitest'
import { balanceOf, limitWhenEditingWithdrawal, sumActiveGroups } from './balance'

describe('balanceOf (saldo de cada pessoa)', () => {
  const totals = [
    { user_id: 'ana', total_cents: 15000 },
    { user_id: 'bia', total_cents: 0 },
    { user_id: null, total_cents: 999 },
  ]

  it('acha o saldo da pessoa', () => {
    expect(balanceOf(totals, 'ana')).toBe(15000)
    expect(balanceOf(totals, 'bia')).toBe(0)
  })

  it('quem não está na lista tem saldo 0', () => {
    expect(balanceOf(totals, 'carla')).toBe(0)
    expect(balanceOf([], 'ana')).toBe(0)
  })

  it('sem login, o saldo é 0 (não pega a linha de ex-participante)', () => {
    expect(balanceOf(totals, undefined)).toBe(0)
  })

  it('total nulo conta como 0', () => {
    expect(balanceOf([{ user_id: 'ana', total_cents: null }], 'ana')).toBe(0)
  })
})

describe('limitWhenEditingWithdrawal', () => {
  it('o valor da retirada editada volta a ficar disponível', () => {
    // saldo atual 50, retirada de 30: pode subir para até 80
    expect(limitWhenEditingWithdrawal(5000, 3000)).toBe(8000)
  })

  it('com saldo zerado, ainda pode manter o valor da própria retirada', () => {
    expect(limitWhenEditingWithdrawal(0, 3000)).toBe(3000)
  })

  it('enquanto o saldo carrega, não há limite', () => {
    expect(limitWhenEditingWithdrawal(null, 3000)).toBeNull()
  })
})

describe('sumActiveGroups (resumo da tela inicial)', () => {
  it('soma guardado e metas só das caixinhas ativas', () => {
    expect(
      sumActiveGroups([
        { archived_at: null, goal_cents: 100000, progress: { total_cents: 25000 } },
        { archived_at: null, goal_cents: 50000, progress: { total_cents: 50000 } },
        { archived_at: '2026-12-01T00:00:00Z', goal_cents: 999999, progress: { total_cents: 999 } },
      ]),
    ).toEqual({ saved: 75000, goal: 150000 })
  })

  it('caixinha sem progresso conta como 0 guardado', () => {
    expect(
      sumActiveGroups([
        { archived_at: null, goal_cents: 1000, progress: null },
        { archived_at: null, goal_cents: 1000, progress: { total_cents: null } },
        { archived_at: null, goal_cents: 1000 },
      ]),
    ).toEqual({ saved: 0, goal: 3000 })
  })

  it('sem caixinhas, tudo zero', () => {
    expect(sumActiveGroups([])).toEqual({ saved: 0, goal: 0 })
  })
})
