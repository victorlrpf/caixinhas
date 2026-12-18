import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WithdrawalForm } from './WithdrawalForm'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

const plain = (s: string | null) => (s ?? '').replace(/\s/g, ' ')

function setup(props: Partial<Parameters<typeof WithdrawalForm>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  const utils = render(
    <WithdrawalForm
      availableCents={10000}
      submitLabel="Salvar retirada"
      onSubmit={onSubmit}
      {...props}
    />,
  )
  return { onSubmit, user, ...utils }
}

async function fill(user: ReturnType<typeof userEvent.setup>, digits: string) {
  await user.type(screen.getByLabelText('Valor'), digits)
  await user.type(screen.getByLabelText('De onde saiu'), 'Inter')
}

describe('WithdrawalForm', () => {
  it('mostra quanto a pessoa pode tirar', () => {
    setup({ availableCents: 12345 })
    expect(plain(screen.getByText(/Você pode tirar até/).parentElement!.textContent)).toContain(
      'R$ 123,45',
    )
  })

  it('envia uma retirada dentro do saldo', async () => {
    const { user, onSubmit } = setup()
    await fill(user, '5000')
    await user.type(screen.getByLabelText('Motivo (opcional)'), 'passagem')
    await user.click(screen.getByRole('button', { name: 'Salvar retirada' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit).toHaveBeenCalledWith({
      amount_cents: 5000,
      institution: 'Inter',
      withdrawn_on: '2026-12-18',
      reason: 'passagem',
    })
  })

  it('aceita tirar o saldo inteiro', async () => {
    const { user, onSubmit } = setup()
    await fill(user, '10000')
    await user.click(screen.getByRole('button', { name: 'Salvar retirada' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0].amount_cents).toBe(10000)
  })

  it('não deixa tirar mais que o saldo', async () => {
    const { user, onSubmit } = setup()
    await fill(user, '10001')
    await user.click(screen.getByRole('button', { name: 'Salvar retirada' }))
    expect(
      await screen.findByText(/Você só pode tirar até R\$\s100,00, que é o seu saldo aqui\./),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('sem saldo, bloqueia o valor e o botão e explica o porquê', () => {
    setup({ availableCents: 0 })
    expect(screen.getByText(/Você ainda não tem saldo nesta caixinha/)).toBeInTheDocument()
    expect(screen.getByLabelText('Valor')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Salvar retirada' })).toBeDisabled()
  })

  it('enquanto o saldo carrega, mostra reticências e espera para salvar', () => {
    setup({ availableCents: null })
    expect(screen.getByText('...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar retirada' })).toBeDisabled()
  })

  it('passa a usar o saldo novo quando ele muda depois de aberto', async () => {
    // ao editar uma retirada, o saldo pode chegar depois do formulário aparecer
    const { user, onSubmit, rerender } = setup({ availableCents: null })
    rerender(
      <WithdrawalForm availableCents={3000} submitLabel="Salvar retirada" onSubmit={onSubmit} />,
    )
    await fill(user, '5000')
    await user.click(screen.getByRole('button', { name: 'Salvar retirada' }))
    expect(await screen.findByText(/Você só pode tirar até R\$\s30,00/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('ao editar, preenche com os dados da retirada', () => {
    setup({
      initial: {
        amount_cents: 2500,
        institution: 'Caixa',
        withdrawn_on: '2026-12-01',
        reason: 'x',
      },
    })
    expect(screen.getByLabelText('Valor')).toHaveValue('25,00')
    expect(screen.getByLabelText('De onde saiu')).toHaveValue('Caixa')
    expect(screen.getByLabelText('Dia')).toHaveValue('2026-12-01')
  })
})
