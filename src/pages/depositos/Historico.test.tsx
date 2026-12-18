import { describe, expect, it, beforeEach, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createSupabaseMock } from '@/test/supabaseMock'
import { renderPage } from '@/test/render'
import { makeDeposit, makeMemberTotal, makeWithdrawal } from '@/test/factories'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSupabaseMock> | null }))
vi.mock('@/lib/supabase', async () => {
  const { createSupabaseMock } = await import('@/test/supabaseMock')
  mock.current = createSupabaseMock()
  return { supabase: mock.current.client }
})
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))

const { default: Historico } = await import('./Historico')
const sb = () => mock.current!
const plain = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ')

beforeEach(() => {
  sb().reset()
  sb().forTable('member_totals', { data: [makeMemberTotal()] })
  sb().forTable('deposits', {
    data: [
      makeDeposit({ id: 'd-dez', deposited_on: '2026-12-10', amount_cents: 20000 }),
      makeDeposit({
        id: 'd-nov',
        deposited_on: '2026-11-05',
        amount_cents: 5000,
        institution: 'Inter',
      }),
    ],
  })
  sb().forTable('withdrawals', {
    data: [makeWithdrawal({ id: 'w-dez', withdrawn_on: '2026-12-15', amount_cents: 3000 })],
  })
})

function open(url = '/caixinhas/g1/depositos') {
  return renderPage(<Historico />, { path: '/caixinhas/:id/depositos', url })
}

describe('histórico (Supabase simulado)', () => {
  it('agrupa por mês com o saldo de cada mês (depósitos menos retiradas)', async () => {
    open()
    const dez = (await screen.findByRole('heading', { name: 'Dezembro de 2026' })).closest(
      'div',
    )!.parentElement!
    expect(plain(within(dez).getByText(/^R\$/).textContent)).toBe('R$ 170,00')
    const nov = screen
      .getByRole('heading', { name: 'Novembro de 2026' })
      .closest('div')!.parentElement!
    expect(plain(within(nov).getByText(/^R\$/).textContent)).toBe('R$ 50,00')
  })

  it('o filtro "Retiradas" mostra só retiradas e não busca depósitos', async () => {
    const user = userEvent.setup()
    open()
    await screen.findByRole('heading', { name: 'Novembro de 2026' })
    sb().reset()
    sb().forTable('member_totals', { data: [makeMemberTotal()] })
    sb().forTable('withdrawals', {
      data: [makeWithdrawal({ id: 'w-dez', withdrawn_on: '2026-12-15', amount_cents: 3000 })],
    })
    await user.click(screen.getByRole('button', { name: 'Retiradas' }))
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Novembro de 2026' })).not.toBeInTheDocument(),
    )
    const hrefs = screen
      .getAllByRole('link')
      .map((l) => l.getAttribute('href'))
      .filter((h) => h?.includes('/retiradas/') || h?.includes('/depositos/'))
    expect(hrefs).toEqual(['/caixinhas/g1/retiradas/w-dez'])
    expect(sb().callsOn('deposits')).toEqual([])
  })

  it('o filtro de mês vira um intervalo de datas na consulta', async () => {
    open('/caixinhas/g1/depositos?mes=2026-12')
    await screen.findByRole('heading', { name: 'Dezembro de 2026' })
    expect(sb().callsOn('deposits')).toContainEqual(['gte', 'deposited_on', '2026-12-01'])
    expect(sb().callsOn('withdrawals')).toContainEqual(['lt', 'withdrawn_on', '2027-01-01'])
  })
})
