import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactElement } from 'react'
import { createSupabaseMock } from '@/test/supabaseMock'
import { makeReminder } from '@/test/factories'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSupabaseMock> | null }))
vi.mock('@/lib/supabase', async () => {
  const { createSupabaseMock } = await import('@/test/supabaseMock')
  mock.current = createSupabaseMock()
  return { supabase: mock.current.client }
})

const { GroupReminder, PendingReminders } = await import('./Reminders')
const sb = () => mock.current!

function show(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  sb().reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'))
})
afterEach(() => vi.useRealTimers())

describe('lembrete na página da caixinha', () => {
  it('avisa quando falta o depósito do mês, com link para depositar', async () => {
    sb().forTable('my_deposit_reminders', { data: [makeReminder()] })
    show(<GroupReminder groupId="g1" reminderDay={10} archived={false} />)
    expect(
      await screen.findByText(
        'Você ainda não registrou depósito em dezembro. O dia combinado era 10.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Registrar depósito' })).toHaveAttribute(
      'href',
      '/caixinhas/g1/depositar',
    )
  })

  it('mostra o dia do lembrete e que a pessoa já depositou', async () => {
    sb().forTable('my_deposit_reminders', {
      data: [makeReminder({ deposited_this_month: true })],
    })
    show(<GroupReminder groupId="g1" reminderDay={10} archived={false} />)
    expect(
      await screen.findByText('Lembrete todo dia 10 · você já depositou em dezembro'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('não mostra nada sem lembrete ou com a caixinha arquivada', () => {
    sb().forTable('my_deposit_reminders', { data: [makeReminder()] })
    const { container, rerender } = show(
      <GroupReminder groupId="g1" reminderDay={null} archived={false} />,
    )
    expect(container).toBeEmptyDOMElement()
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <GroupReminder groupId="g1" reminderDay={10} archived />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe('lembretes na tela inicial', () => {
  it('lista só as caixinhas em que falta o depósito', async () => {
    sb().forTable('my_deposit_reminders', {
      data: [
        makeReminder({ group_id: 'g1', group_name: 'Praia', due_on: '2026-12-18' }),
        makeReminder({ group_id: 'g2', group_name: 'Carro', deposited_this_month: true }),
        makeReminder({ group_id: 'g3', group_name: 'Natal', due_on: '2026-12-25' }),
      ],
    })
    show(<PendingReminders />)
    expect(await screen.findByText('Falta seu depósito deste mês')).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', '/caixinhas/g1/depositar')
    expect(links[0]).toHaveTextContent('Praia')
    expect(links[0]).toHaveTextContent('Hoje é o dia combinado para depositar.')
  })

  it('some quando nada está pendente', async () => {
    sb().forTable('my_deposit_reminders', { data: [] })
    const { container } = show(<PendingReminders />)
    await Promise.resolve()
    expect(container).toBeEmptyDOMElement()
  })
})
