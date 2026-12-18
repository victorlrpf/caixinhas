import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createSupabaseMock } from '@/test/supabaseMock'
import { renderPage } from '@/test/render'
import { makeGroup, makeMemberTotal, makeWithdrawal } from '@/test/factories'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSupabaseMock> | null }))
vi.mock('@/lib/supabase', async () => {
  const { createSupabaseMock } = await import('@/test/supabaseMock')
  mock.current = createSupabaseMock()
  return { supabase: mock.current.client }
})
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))

const { default: RegistrarRetirada } = await import('./RegistrarRetirada')
const { default: DetalheRetirada } = await import('./DetalheRetirada')
const sb = () => mock.current!
const plain = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ')
const available = () => plain(screen.getByText(/Você pode tirar até/).parentElement?.textContent)

function serveGroup(group = makeGroup()) {
  const { progress, ...row } = group
  sb().forTable('groups', { data: row })
  sb().forTable('group_progress', { data: progress })
}

beforeEach(() => {
  sb().reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'))
})
afterEach(() => vi.useRealTimers())

describe('registrar retirada (Supabase simulado)', () => {
  function open() {
    return renderPage(<RegistrarRetirada />, {
      path: '/caixinhas/:id/retirar',
      url: '/caixinhas/g1/retirar',
    })
  }

  it('usa o saldo de quem está logado como limite, não o de outra pessoa', async () => {
    serveGroup()
    sb().forTable('member_totals', {
      data: [
        makeMemberTotal({ user_id: 'u2', full_name: 'Bia', total_cents: 90000 }),
        makeMemberTotal({ user_id: 'u1', total_cents: 4000 }),
      ],
    })
    open()
    await waitFor(() => expect(available()).toContain('R$ 40,00'))
  })

  it('salva a retirada em nome de quem está logado e volta para a caixinha', async () => {
    serveGroup()
    sb().forTable('member_totals', { data: [makeMemberTotal({ total_cents: 4000 })] })
    sb().forTable('withdrawals', { data: { id: 'w-novo' } })
    const user = userEvent.setup()
    open()
    await waitFor(() => expect(available()).toContain('R$ 40,00'))
    await user.type(screen.getByLabelText('Valor'), '4000')
    await user.type(screen.getByLabelText('De onde saiu'), 'Nubank')
    await user.click(screen.getByRole('button', { name: 'Salvar retirada' }))
    expect(await screen.findByText('outra página')).toBeInTheDocument()
    expect(sb().callsOn('withdrawals')).toContainEqual([
      'insert',
      {
        amount_cents: 4000,
        institution: 'Nubank',
        withdrawn_on: '2026-12-18',
        reason: null,
        group_id: 'g1',
        user_id: 'u1',
      },
    ])
  })

  it('não chama o banco quando o valor passa do saldo', async () => {
    serveGroup()
    sb().forTable('member_totals', { data: [makeMemberTotal({ total_cents: 4000 })] })
    const user = userEvent.setup()
    open()
    await waitFor(() => expect(available()).toContain('R$ 40,00'))
    await user.type(screen.getByLabelText('Valor'), '4001')
    await user.type(screen.getByLabelText('De onde saiu'), 'Nubank')
    await user.click(screen.getByRole('button', { name: 'Salvar retirada' }))
    expect(await screen.findByText(/Você só pode tirar até/)).toBeInTheDocument()
    expect(
      sb()
        .callsOn('withdrawals')
        .some(([m]) => m === 'insert'),
    ).toBe(false)
  })

  it('mostra o erro do banco se a retirada for recusada lá', async () => {
    serveGroup()
    sb().forTable('member_totals', { data: [makeMemberTotal({ total_cents: 4000 })] })
    sb().forTable('withdrawals', {
      error: { message: 'Você só pode tirar até R$ 10,00, que é o seu saldo nesta caixinha.' },
    })
    const user = userEvent.setup()
    open()
    await waitFor(() => expect(available()).toContain('R$ 40,00'))
    await user.type(screen.getByLabelText('Valor'), '3000')
    await user.type(screen.getByLabelText('De onde saiu'), 'Nubank')
    await user.click(screen.getByRole('button', { name: 'Salvar retirada' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('que é o seu saldo nesta caixinha')
    expect(screen.queryByText('outra página')).not.toBeInTheDocument()
  })

  it('caixinha arquivada não aceita retirada', async () => {
    serveGroup(makeGroup({ archived_at: '2026-12-10T00:00:00Z' }))
    sb().forTable('member_totals', { data: [makeMemberTotal()] })
    open()
    expect(
      await screen.findByText('Esta caixinha está arquivada e não aceita retiradas.'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Valor')).not.toBeInTheDocument()
  })
})

describe('editar retirada (Supabase simulado)', () => {
  it('o valor da própria retirada volta para o limite ao editar', async () => {
    serveGroup()
    // saldo atual R$ 10,00 depois de uma retirada de R$ 30,00: dá para editar até R$ 40,00
    sb().forTable('member_totals', { data: [makeMemberTotal({ total_cents: 1000 })] })
    sb().forTable('withdrawals', { data: makeWithdrawal({ id: 'w1', amount_cents: 3000 }) })
    const user = userEvent.setup()
    renderPage(<DetalheRetirada />, {
      path: '/caixinhas/:id/retiradas/:retiradaId',
      url: '/caixinhas/g1/retiradas/w1',
    })
    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    await waitFor(() => expect(available()).toContain('R$ 40,00'))
    expect(screen.getByLabelText('Valor')).toHaveValue('30,00')
  })

  it('quem não é o autor nem o dono não vê editar nem apagar', async () => {
    serveGroup(makeGroup({ owner_id: 'u3' }))
    sb().forTable('member_totals', { data: [] })
    sb().forTable('withdrawals', {
      data: makeWithdrawal({
        id: 'w1',
        user_id: 'u2',
        author: { full_name: 'Bia', avatar_url: null },
      }),
    })
    renderPage(<DetalheRetirada />, {
      path: '/caixinhas/:id/retiradas/:retiradaId',
      url: '/caixinhas/g1/retiradas/w1',
    })
    expect(await screen.findByText('Bia')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Apagar retirada' })).not.toBeInTheDocument()
  })
})
