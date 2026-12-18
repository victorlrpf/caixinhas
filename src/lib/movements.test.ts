import { describe, expect, it } from 'vitest'
import { makeDeposit, makeWithdrawal } from '@/test/factories'
import {
  fromDeposit,
  fromWithdrawal,
  groupByMonth,
  mergeMovements,
  movementPath,
  signedCents,
  summarizeMovements,
} from './movements'

describe('fromDeposit e fromWithdrawal', () => {
  it('converte um depósito para o formato comum', () => {
    const d = makeDeposit({ id: 'd1', amount_cents: 5000, note: 'parte do 13º' })
    expect(fromDeposit(d)).toEqual({
      kind: 'deposit',
      id: 'd1',
      user_id: 'u1',
      day: '2026-12-10',
      created_at: d.created_at,
      amount_cents: 5000,
      institution: 'Nubank',
      note: 'parte do 13º',
      author: { full_name: 'Ana', avatar_url: null },
    })
  })

  it('converte uma retirada usando o motivo como observação', () => {
    const w = makeWithdrawal({ id: 'w1', reason: 'passagem', withdrawn_on: '2026-12-15' })
    expect(fromWithdrawal(w)).toMatchObject({
      kind: 'withdrawal',
      id: 'w1',
      day: '2026-12-15',
      note: 'passagem',
    })
  })
})

describe('mergeMovements', () => {
  it('junta depósitos e retiradas do mais recente para o mais antigo', () => {
    const list = mergeMovements(
      [
        makeDeposit({ id: 'd-antigo', deposited_on: '2026-11-01' }),
        makeDeposit({ id: 'd-novo', deposited_on: '2026-12-15' }),
      ],
      [makeWithdrawal({ id: 'w-meio', withdrawn_on: '2026-12-01' })],
    )
    expect(list.map((m) => m.id)).toEqual(['d-novo', 'w-meio', 'd-antigo'])
  })

  it('no mesmo dia, o registrado por último vem primeiro', () => {
    const list = mergeMovements(
      [makeDeposit({ id: 'cedo', deposited_on: '2026-12-10', created_at: '2026-12-10T08:00:00Z' })],
      [
        makeWithdrawal({
          id: 'tarde',
          withdrawn_on: '2026-12-10',
          created_at: '2026-12-10T20:00:00Z',
        }),
      ],
    )
    expect(list.map((m) => m.id)).toEqual(['tarde', 'cedo'])
  })

  it('aceita listas vazias ou ausentes', () => {
    expect(mergeMovements()).toEqual([])
    expect(mergeMovements(undefined, [makeWithdrawal({ id: 'w' })]).map((m) => m.id)).toEqual(['w'])
  })

  it('não altera as listas recebidas', () => {
    const deposits = [makeDeposit({ deposited_on: '2026-01-01' }), makeDeposit()]
    const before = deposits.map((d) => d.id)
    mergeMovements(deposits, [])
    expect(deposits.map((d) => d.id)).toEqual(before)
  })
})

describe('signedCents e summarizeMovements', () => {
  const list = mergeMovements(
    [makeDeposit({ amount_cents: 10000 }), makeDeposit({ amount_cents: 5050, user_id: 'u2' })],
    [makeWithdrawal({ amount_cents: 3000 }), makeWithdrawal({ amount_cents: 1 })],
  )

  it('depósito soma e retirada desconta', () => {
    expect(signedCents(fromDeposit(makeDeposit({ amount_cents: 700 })))).toBe(700)
    expect(signedCents(fromWithdrawal(makeWithdrawal({ amount_cents: 700 })))).toBe(-700)
  })

  it('soma o que entrou, o que saiu e o saldo', () => {
    expect(summarizeMovements(list)).toEqual({ deposited: 15050, withdrawn: 3001, net: 12049 })
  })

  it('o saldo é igual à soma dos valores com sinal', () => {
    const net = list.reduce((s, m) => s + signedCents(m), 0)
    expect(summarizeMovements(list).net).toBe(net)
  })

  it('lista vazia dá tudo zero', () => {
    expect(summarizeMovements([])).toEqual({ deposited: 0, withdrawn: 0, net: 0 })
  })

  it('o saldo fica negativo se só houver retiradas no filtro', () => {
    expect(summarizeMovements([fromWithdrawal(makeWithdrawal({ amount_cents: 500 }))]).net).toBe(
      -500,
    )
  })
})

describe('groupByMonth', () => {
  it('agrupa por mês na ordem da lista', () => {
    const list = mergeMovements(
      [
        makeDeposit({ id: 'dez-1', deposited_on: '2026-12-20' }),
        makeDeposit({ id: 'nov', deposited_on: '2026-11-30' }),
      ],
      [makeWithdrawal({ id: 'dez-2', withdrawn_on: '2026-12-01' })],
    )
    const groups = groupByMonth(list)
    expect(groups.map(([month]) => month)).toEqual(['2026-12', '2026-11'])
    expect(groups[0][1].map((m) => m.id)).toEqual(['dez-1', 'dez-2'])
    expect(groups[1][1].map((m) => m.id)).toEqual(['nov'])
  })

  it('separa meses iguais de anos diferentes', () => {
    const list = mergeMovements(
      [makeDeposit({ deposited_on: '2026-12-01' }), makeDeposit({ deposited_on: '2025-12-01' })],
      [],
    )
    expect(groupByMonth(list).map(([m]) => m)).toEqual(['2026-12', '2025-12'])
  })
})

describe('movementPath', () => {
  it('leva para a página certa de cada tipo', () => {
    expect(movementPath('g1', { kind: 'deposit', id: 'd1' })).toBe('/caixinhas/g1/depositos/d1')
    expect(movementPath('g1', { kind: 'withdrawal', id: 'w1' })).toBe('/caixinhas/g1/retiradas/w1')
  })
})
