import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { fromDeposit, fromWithdrawal } from '@/lib/movements'
import { makeDeposit, makeWithdrawal } from '@/test/factories'
import { MovementRow } from './MovementRow'

const plain = (s: string | null) => (s ?? '').replace(/\s/g, ' ')

function renderRow(movement: Parameters<typeof MovementRow>[0]['movement']) {
  render(
    <MemoryRouter>
      <MovementRow movement={movement} groupId="g1" />
    </MemoryRouter>,
  )
  return screen.getByRole('link')
}

describe('MovementRow', () => {
  it('depósito aparece com + e leva para o depósito', () => {
    const row = renderRow(
      fromDeposit(makeDeposit({ id: 'd1', amount_cents: 15000, deposited_on: '2026-12-05' })),
    )
    expect(row).toHaveAttribute('href', '/caixinhas/g1/depositos/d1')
    expect(plain(row.textContent)).toContain('+R$ 150,00')
    expect(plain(row.textContent)).toContain('Ana · depósito')
    expect(plain(row.textContent)).toContain('Nubank · 5 de dez')
  })

  it('retirada aparece com − e o motivo', () => {
    const row = renderRow(
      fromWithdrawal(makeWithdrawal({ id: 'w1', amount_cents: 2000, reason: 'passagem' })),
    )
    expect(row).toHaveAttribute('href', '/caixinhas/g1/retiradas/w1')
    expect(plain(row.textContent)).toContain('−R$ 20,00')
    expect(plain(row.textContent)).toContain('· retirada')
    expect(plain(row.textContent)).toContain('· passagem')
  })

  it('não mostra a observação do depósito na linha', () => {
    const row = renderRow(fromDeposit(makeDeposit({ note: 'segredo' })))
    expect(row.textContent).not.toContain('segredo')
  })

  it('quem saiu da caixinha aparece como ex-participante', () => {
    const row = renderRow(fromDeposit(makeDeposit({ author: null })))
    expect(row.textContent).toContain('Ex-participante')
  })
})
