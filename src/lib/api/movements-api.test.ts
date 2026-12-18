import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSupabaseMock } from '@/test/supabaseMock'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSupabaseMock> | null }))
vi.mock('../supabase', async () => {
  const { createSupabaseMock } = await import('@/test/supabaseMock')
  mock.current = createSupabaseMock()
  return { supabase: mock.current.client }
})

const { listDeposits, getDeposit, createDeposit, updateDeposit, deleteDeposit } =
  await import('./deposits')
const { listWithdrawals, createWithdrawal, deleteWithdrawal, getWithdrawal } =
  await import('./withdrawals')
const sb = () => mock.current!

beforeEach(() => sb().reset())

describe('API de depósitos (Supabase simulado)', () => {
  it('lista os depósitos da caixinha, mais recentes primeiro', async () => {
    sb().willReturn({ data: [{ id: 'd1' }] })
    const list = await listDeposits('g1')
    expect(list).toEqual([{ id: 'd1' }])
    expect(sb().callsOn('deposits')).toEqual([
      ['from', 'deposits'],
      ['select', expect.stringContaining('author:profiles')],
      ['eq', 'group_id', 'g1'],
      ['order', 'deposited_on', { ascending: false }],
      ['order', 'created_at', { ascending: false }],
    ])
  })

  it('aplica os filtros de pessoa, banco, mês e limite', async () => {
    await listDeposits('g1', { userId: 'u2', institution: 'Inter', month: '2026-12' }, 5)
    const calls = sb().callsOn('deposits')
    expect(calls).toContainEqual(['eq', 'user_id', 'u2'])
    expect(calls).toContainEqual(['eq', 'institution', 'Inter'])
    expect(calls).toContainEqual(['gte', 'deposited_on', '2026-12-01'])
    expect(calls).toContainEqual(['lt', 'deposited_on', '2027-01-01'])
    expect(calls).toContainEqual(['limit', 5])
  })

  it('repassa o erro do banco', async () => {
    const error = { message: 'falhou' }
    sb().willReturn({ data: null, error })
    await expect(listDeposits('g1')).rejects.toBe(error)
  })

  it('avisa quando o depósito não existe', async () => {
    sb().willReturn({ data: null })
    await expect(getDeposit('x')).rejects.toThrow('Depósito não encontrado.')
  })

  it('cria o depósito na caixinha e em nome de quem está logado', async () => {
    sb().willReturn({ data: { id: 'novo' } })
    const input = {
      amount_cents: 5000,
      institution: 'Nubank',
      deposited_on: '2026-12-18',
      note: null,
    }
    await expect(createDeposit('g1', 'u1', input)).resolves.toEqual({ id: 'novo' })
    expect(sb().callsOn('deposits')).toContainEqual([
      'insert',
      { ...input, group_id: 'g1', user_id: 'u1' },
    ])
  })

  it('atualiza só o depósito pedido', async () => {
    sb().willReturn({ data: { id: 'd1' } })
    await updateDeposit('d1', {
      amount_cents: 1,
      institution: 'Inter',
      deposited_on: '2026-12-01',
      note: 'x',
    })
    expect(sb().callsOn('deposits')).toContainEqual(['eq', 'id', 'd1'])
  })

  it('apagar sem permissão (nenhuma linha apagada) vira erro', async () => {
    sb().willReturn({ count: 0 })
    await expect(deleteDeposit('d1')).rejects.toThrow(
      'Você não tem permissão para apagar este depósito.',
    )
  })

  it('apagar com sucesso não dá erro', async () => {
    sb().willReturn({ count: 1 })
    await expect(deleteDeposit('d1')).resolves.toBeUndefined()
  })

  it('mostra a mensagem do banco quando o saldo ficaria negativo', async () => {
    const error = {
      message:
        'Não dá para apagar este depósito: parte desse dinheiro já foi retirada, e o saldo da pessoa ficaria negativo. Apague a retirada antes.',
    }
    sb().willReturn({ error })
    await expect(deleteDeposit('d1')).rejects.toBe(error)
  })
})

describe('API de retiradas (Supabase simulado)', () => {
  it('filtra pelo dia da retirada, não pelo do depósito', async () => {
    await listWithdrawals('g1', { month: '2026-02' })
    const calls = sb().callsOn('withdrawals')
    expect(calls).toContainEqual(['order', 'withdrawn_on', { ascending: false }])
    expect(calls).toContainEqual(['gte', 'withdrawn_on', '2026-02-01'])
    expect(calls).toContainEqual(['lt', 'withdrawn_on', '2026-03-01'])
  })

  it('cria a retirada na caixinha e em nome de quem está logado', async () => {
    sb().willReturn({ data: { id: 'w1' } })
    const input = {
      amount_cents: 2000,
      institution: 'Inter',
      withdrawn_on: '2026-12-18',
      reason: 'passagem',
    }
    await createWithdrawal('g1', 'u1', input)
    expect(sb().callsOn('withdrawals')).toContainEqual([
      'insert',
      { ...input, group_id: 'g1', user_id: 'u1' },
    ])
  })

  it('repassa o erro de saldo insuficiente do banco', async () => {
    const error = { message: 'Você só pode tirar até R$ 10,00, que é o seu saldo nesta caixinha.' }
    sb().willReturn({ error })
    await expect(
      createWithdrawal('g1', 'u1', {
        amount_cents: 99999,
        institution: 'Inter',
        withdrawn_on: '2026-12-18',
        reason: null,
      }),
    ).rejects.toBe(error)
  })

  it('avisa quando a retirada não existe', async () => {
    sb().willReturn({ data: null })
    await expect(getWithdrawal('x')).rejects.toThrow('Retirada não encontrada.')
  })

  it('apagar sem permissão vira erro', async () => {
    sb().willReturn({ count: 0 })
    await expect(deleteWithdrawal('w1')).rejects.toThrow(
      'Você não tem permissão para apagar esta retirada.',
    )
  })
})
