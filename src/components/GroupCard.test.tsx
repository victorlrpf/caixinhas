import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { makeGroup, makeProgress } from '@/test/factories'
import { GroupCard } from './GroupCard'

const plain = (s: string | null) => (s ?? '').replace(/\s/g, ' ')

function renderCard(group = makeGroup()) {
  return render(
    <MemoryRouter>
      <GroupCard group={group} />
    </MemoryRouter>,
  )
}

describe('GroupCard', () => {
  it('mostra nome, total guardado, meta e porcentagem', () => {
    renderCard()
    const card = screen.getByRole('link')
    expect(card).toHaveAttribute('href', '/caixinhas/g1')
    expect(plain(card.textContent)).toContain('Viagem para a praia')
    expect(plain(card.textContent)).toContain('R$ 250,00')
    expect(plain(card.textContent)).toContain('de R$ 1.000,00')
    expect(screen.getByText('25%')).toBeInTheDocument()
    expect(screen.getByText(/2 pessoas/)).toBeInTheDocument()
  })

  it('usa o singular para uma pessoa e avisa quando está arquivada', () => {
    renderCard(
      makeGroup({
        archived_at: '2026-12-10T00:00:00Z',
        progress: makeProgress({ members_count: 1 }),
      }),
    )
    expect(screen.getByText(/1 pessoa · arquivada/)).toBeInTheDocument()
  })

  it('sem progresso ainda, mostra zero', () => {
    renderCard(makeGroup({ progress: null }))
    expect(plain(screen.getByRole('link').textContent)).toContain('R$ 0,00')
    expect(screen.getByText('0%')).toBeInTheDocument()
  })

  it('mostra o total líquido depois de retiradas', () => {
    renderCard(
      makeGroup({
        progress: makeProgress({
          deposited_cents: 50000,
          withdrawn_cents: 20000,
          total_cents: 30000,
          percent: 30,
        }),
      }),
    )
    expect(plain(screen.getByRole('link').textContent)).toContain('R$ 300,00')
    expect(screen.getByText('30%')).toBeInTheDocument()
  })
})
