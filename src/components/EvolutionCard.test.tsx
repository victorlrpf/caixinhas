import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createSupabaseMock } from '@/test/supabaseMock'
import { colorOf } from '@/lib/colors'
import { buildEvolution, forecastGoal } from '@/lib/evolution'
import { EvolutionChart } from './EvolutionChart'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSupabaseMock> | null }))
vi.mock('@/lib/supabase', async () => {
  const { createSupabaseMock } = await import('@/test/supabaseMock')
  mock.current = createSupabaseMock()
  return { supabase: mock.current.client }
})

const { EvolutionCard } = await import('./EvolutionCard')
const sb = () => mock.current!
const plain = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ')

function renderCard(goal = 100000, target: string | null = null) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <EvolutionCard groupId="g1" goalCents={goal} targetDate={target} color={colorOf('emerald')} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  sb().reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'))
})
afterEach(() => vi.useRealTimers())

describe('cartão de evolução', () => {
  it('busca os totais por mês da caixinha em ordem', async () => {
    sb().forTable('group_monthly_totals', { data: [] })
    renderCard()
    await screen.findByText('O gráfico aparece com o primeiro depósito')
    expect(sb().callsOn('group_monthly_totals')).toEqual([
      ['from', 'group_monthly_totals'],
      ['select', '*'],
      ['eq', 'group_id', 'g1'],
      ['order', 'month', { ascending: true }],
    ])
  })

  it('desenha o gráfico com a previsão e a tabela mês a mês', async () => {
    sb().forTable('group_monthly_totals', {
      data: [
        { group_id: 'g1', month: '2026-11-01', deposited_cents: 20000, withdrawn_cents: 0 },
        { group_id: 'g1', month: '2026-12-01', deposited_cents: 25000, withdrawn_cents: 5000 },
      ],
    })
    renderCard(100000, '2027-06-30')
    const chart = await screen.findByRole('img', { name: /total guardado mês a mês/ })
    expect(plain(chart.getAttribute('aria-label'))).toContain(
      'Hoje: R$ 400,00, meta de R$ 1.000,00',
    )
    expect(screen.getByTestId('linha-previsao')).toBeInTheDocument()
    expect(plain(screen.getByTestId('previsao').textContent)).toBe(
      'No ritmo dos últimos 2 meses (R$ 200,00 por mês), a meta chega em março de 2027. Dá tempo antes da data-alvo.',
    )
    const rows = screen.getAllByRole('row').map((r) => plain(r.textContent))
    expect(rows).toEqual([
      'MêsNo mêsTotal',
      'Dezembro de 2026+R$ 200,00R$ 400,00',
      'Novembro de 2026+R$ 200,00R$ 200,00',
    ])
  })

  it('mostra o erro e deixa tentar de novo', async () => {
    sb().forTable('group_monthly_totals', { error: { message: 'falhou' } })
    renderCard()
    expect(await screen.findByText('falhou')).toBeInTheDocument()
  })
})

describe('gráfico de evolução', () => {
  const points = buildEvolution(
    [
      { month: '2026-10-01', deposited_cents: 30000, withdrawn_cents: 0 },
      { month: '2026-11-01', deposited_cents: 0, withdrawn_cents: 10000 },
      { month: '2026-12-01', deposited_cents: 30000, withdrawn_cents: 0 },
    ],
    '2026-12',
  )

  function draw(goal: number) {
    return render(
      <EvolutionChart
        points={points}
        goalCents={goal}
        forecast={forecastGoal(points, goal)}
        strokeClass="stroke-emerald-500"
        fillClass="fill-emerald-500"
      />,
    )
  }

  it('mostra o mês escolhido pelo teclado, com o total e o saldo do mês', () => {
    draw(100000)
    const chart = screen.getByRole('img')
    fireEvent.focus(chart)
    expect(plain(screen.getByRole('status').textContent)).toBe(
      'Dezembro de 2026Total R$ 500,00No mês +R$ 300,00',
    )
    fireEvent.keyDown(chart, { key: 'ArrowLeft' })
    expect(plain(screen.getByRole('status').textContent)).toBe(
      'Novembro de 2026Total R$ 200,00No mês −R$ 100,00',
    )
    fireEvent.keyDown(chart, { key: 'Escape' })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('mostra o rótulo da meta e os meses no eixo, inclusive os da previsão', () => {
    draw(100000)
    const text = plain(document.body.textContent)
    expect(text).toContain('Meta R$ 1 mil')
    expect(text).toContain('out 26')
    // ritmo de R$ 166,67/mês, faltam R$ 500 => 3 meses => março de 2027
    expect(text).toContain('mar')
  })

  it('sem previsão desenhada quando a meta já foi batida', () => {
    draw(40000)
    expect(screen.queryByTestId('linha-previsao')).not.toBeInTheDocument()
  })
})
