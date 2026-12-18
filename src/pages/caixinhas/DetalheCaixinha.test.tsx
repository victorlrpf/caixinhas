import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { createSupabaseMock } from '@/test/supabaseMock'
import { renderPage } from '@/test/render'
import {
  makeDeposit,
  makeGroup,
  makeMemberTotal,
  makeProgress,
  makeWithdrawal,
} from '@/test/factories'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSupabaseMock> | null }))
vi.mock('@/lib/supabase', async () => {
  const { createSupabaseMock } = await import('@/test/supabaseMock')
  mock.current = createSupabaseMock()
  return { supabase: mock.current.client }
})
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }))

const { default: DetalheCaixinha } = await import('./DetalheCaixinha')
const sb = () => mock.current!
const plain = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ')

function serve({
  group = makeGroup(),
  totals = [makeMemberTotal()],
  deposits = [makeDeposit()],
  withdrawals = [] as ReturnType<typeof makeWithdrawal>[],
} = {}) {
  const { progress, ...row } = group
  sb().forTable('groups', { data: row })
  sb().forTable('group_progress', { data: progress })
  sb().forTable('member_totals', { data: totals })
  sb().forTable('deposits', { data: deposits })
  sb().forTable('withdrawals', { data: withdrawals })
}

function open() {
  return renderPage(<DetalheCaixinha />, { path: '/caixinhas/:id', url: '/caixinhas/g1' })
}

beforeEach(() => {
  sb().reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'))
})
afterEach(() => vi.useRealTimers())

describe('página da caixinha (Supabase simulado)', () => {
  it('mostra guardado, meta, quanto falta e a porcentagem', async () => {
    serve()
    open()
    expect(await screen.findByText('Viagem para a praia')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()
    const body = plain(document.body.textContent)
    expect(body).toContain('GuardadoR$ 250,00')
    expect(body).toContain('meta de R$ 1.000,00')
    expect(body).toContain('FaltaR$ 750,00')
  })

  it('separa o que entrou e o que saiu quando há retiradas', async () => {
    serve({
      group: makeGroup({
        progress: makeProgress({
          deposited_cents: 40000,
          withdrawn_cents: 15000,
          total_cents: 25000,
        }),
      }),
    })
    open()
    await screen.findByText('Viagem para a praia')
    expect(plain(document.body.textContent)).toContain('R$ 400,00 guardado · R$ 150,00 retirado')
  })

  it('mostra quanto guardar por mês e por pessoa até a data-alvo', async () => {
    serve({
      group: makeGroup({
        target_date: '2027-02-28',
        progress: makeProgress({ remaining_cents: 75000, members_count: 3 }),
      }),
    })
    open()
    await screen.findByText('Viagem para a praia')
    // dezembro, janeiro e fevereiro: R$ 750 / 3 meses = R$ 250 por mês, R$ 83,34 por pessoa
    expect(plain(document.body.textContent)).toContain(
      'Guardando R$ 250,00 por mês (R$ 83,34 por pessoa), vocês chegam lá em 3 meses.',
    )
  })

  it('avisa quando a data-alvo passou sem bater a meta', async () => {
    serve({ group: makeGroup({ target_date: '2026-11-30' }) })
    open()
    expect(
      await screen.findByText('A data-alvo já passou e a meta ainda não foi batida.'),
    ).toBeInTheDocument()
  })

  it('comemora a meta batida e não mostra quanto falta', async () => {
    serve({
      group: makeGroup({
        progress: makeProgress({ total_cents: 120000, remaining_cents: 0, percent: 120 }),
      }),
    })
    open()
    expect(await screen.findByText('Meta batida')).toBeInTheDocument()
    expect(screen.queryByText('Falta')).not.toBeInTheDocument()
  })

  it('mostra o saldo de cada pessoa, já descontando as retiradas', async () => {
    serve({
      totals: [
        makeMemberTotal({
          user_id: 'u1',
          full_name: 'Ana',
          deposited_cents: 20000,
          withdrawn_cents: 5000,
          total_cents: 15000,
          share_percent: 60,
        }),
        makeMemberTotal({
          user_id: 'u2',
          full_name: 'Bia',
          total_cents: 10000,
          share_percent: 40,
          is_member: false,
        }),
      ],
    })
    open()
    expect(
      await screen.findByText('guardou R$ 200,00 · tirou', { exact: false }),
    ).toBeInTheDocument()
    const body = plain(document.body.textContent)
    expect(body).toContain('Ana (você)R$ 150,00')
    expect(body).toContain('Bia · saiuR$ 100,00')
    expect(screen.getByText('60%')).toBeInTheDocument()
    expect(screen.getByText('40%')).toBeInTheDocument()
  })

  it('lista as últimas movimentações com depósitos e retiradas juntos', async () => {
    serve({
      deposits: [makeDeposit({ id: 'd1', deposited_on: '2026-12-10', amount_cents: 10000 })],
      withdrawals: [makeWithdrawal({ id: 'w1', withdrawn_on: '2026-12-15', amount_cents: 2500 })],
    })
    open()
    await screen.findByText('−', { exact: false })
    const hrefs = screen
      .getAllByRole('link')
      .map((l) => l.getAttribute('href') ?? '')
      .filter((h) => /\/(depositos|retiradas)\/[^/]+$/.test(h))
    expect(hrefs).toEqual(['/caixinhas/g1/retiradas/w1', '/caixinhas/g1/depositos/d1'])
    expect(sb().callsOn('deposits')).toContainEqual(['limit', 5])
  })

  it('caixinha arquivada não oferece depósito nem retirada', async () => {
    serve({ group: makeGroup({ archived_at: '2026-12-10T00:00:00Z' }) })
    open()
    expect(await screen.findByText(/Esta caixinha está arquivada/)).toBeInTheDocument()
    expect(screen.queryByText('Registrar depósito')).not.toBeInTheDocument()
  })

  it('só o dono vê o botão de configurações', async () => {
    serve({ group: makeGroup({ owner_id: 'outra-pessoa' }) })
    open()
    await screen.findByText('Viagem para a praia')
    expect(screen.queryByLabelText('Configurações')).not.toBeInTheDocument()
  })

  it('mostra a mensagem quando a caixinha não existe', async () => {
    serve()
    sb().forTable('groups', { data: null })
    open()
    expect(
      await screen.findByText('Caixinha não encontrada ou você não participa dela.'),
    ).toBeInTheDocument()
  })
})
