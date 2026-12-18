import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DepositForm } from './DepositForm'

beforeEach(() => {
  // só o relógio é falso: o resto dos timers fica real para o user-event funcionar
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

function setup(props: Partial<Parameters<typeof DepositForm>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  render(<DepositForm submitLabel="Salvar depósito" onSubmit={onSubmit} {...props} />)
  return { onSubmit, user }
}

describe('DepositForm', () => {
  it('começa com o dia de hoje e sem valor', () => {
    setup()
    expect(screen.getByLabelText('Valor')).toHaveValue('')
    expect(screen.getByLabelText('Dia')).toHaveValue('2026-12-18')
    expect(screen.getByLabelText('Dia')).toHaveAttribute('max', '2026-12-18')
  })

  it('aplica a máscara de reais enquanto digita', async () => {
    const { user } = setup()
    await user.type(screen.getByLabelText('Valor'), '123456')
    expect(screen.getByLabelText('Valor')).toHaveValue('1.234,56')
  })

  it('envia o depósito em centavos, com textos sem espaços sobrando', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText('Valor'), '15050')
    await user.type(screen.getByLabelText('Onde você guardou'), '  Banco do bairro  ')
    await user.type(screen.getByLabelText('Observação (opcional)'), '  parte do 13º ')
    await user.click(screen.getByRole('button', { name: 'Salvar depósito' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith({
      amount_cents: 15050,
      institution: 'Banco do bairro',
      deposited_on: '2026-12-18',
      note: 'parte do 13º',
    })
  })

  it('observação vazia vai como null', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText('Valor'), '100')
    await user.click(screen.getByRole('button', { name: 'Nubank' }))
    await user.click(screen.getByRole('button', { name: 'Salvar depósito' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ institution: 'Nubank', note: null })
  })

  it('mostra os erros e não envia um formulário vazio', async () => {
    const { user, onSubmit } = setup()
    await user.click(screen.getByRole('button', { name: 'Salvar depósito' }))
    expect(await screen.findByText('Digite um valor a partir de R$ 0,01.')).toBeInTheDocument()
    expect(screen.getByText('Diga onde o dinheiro foi guardado.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('não aceita dia futuro', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText('Valor'), '100')
    await user.type(screen.getByLabelText('Onde você guardou'), 'Inter')
    fireEvent.change(screen.getByLabelText('Dia'), { target: { value: '2026-12-19' } })
    await user.click(screen.getByRole('button', { name: 'Salvar depósito' }))
    expect(await screen.findByText('O dia não pode ser depois de hoje.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('ao editar, preenche com os dados do depósito', () => {
    setup({
      initial: {
        amount_cents: 123456,
        institution: 'Itaú',
        deposited_on: '2026-11-02',
        note: 'bônus',
      },
    })
    expect(screen.getByLabelText('Valor')).toHaveValue('1.234,56')
    expect(screen.getByLabelText('Onde você guardou')).toHaveValue('Itaú')
    expect(screen.getByLabelText('Dia')).toHaveValue('2026-11-02')
    expect(screen.getByLabelText('Observação (opcional)')).toHaveValue('bônus')
  })

  it('mostra o erro que veio do servidor', () => {
    setup({ error: { message: 'Esta caixinha está arquivada e não aceita depósitos.' } })
    expect(screen.getByRole('alert')).toHaveTextContent('Esta caixinha está arquivada')
  })
})
