import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GroupForm } from './GroupForm'

describe('formulário da caixinha: lembrete de depósito', () => {
  it('começa sem lembrete e envia null', async () => {
    const onSubmit = vi.fn(async () => {})
    render(<GroupForm submitLabel="Criar" onSubmit={onSubmit} />)
    expect(screen.getByLabelText('Lembrete de depósito')).toHaveValue('')
    await userEvent.type(screen.getByLabelText('Nome'), 'Praia')
    await userEvent.type(screen.getByLabelText('Meta'), '100000')
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ reminder_day: null }))
  })

  it('envia o dia escolhido', async () => {
    const onSubmit = vi.fn(async () => {})
    render(<GroupForm submitLabel="Criar" onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Nome'), 'Praia')
    await userEvent.type(screen.getByLabelText('Meta'), '100000')
    await userEvent.selectOptions(screen.getByLabelText('Lembrete de depósito'), 'Todo dia 10')
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Praia', goal_cents: 100000, reminder_day: 10 }),
    )
  })

  it('mostra o dia já salvo ao editar e permite tirar o lembrete', async () => {
    const onSubmit = vi.fn(async () => {})
    render(
      <GroupForm
        submitLabel="Salvar"
        onSubmit={onSubmit}
        initial={{ name: 'Praia', goal_cents: 50000, reminder_day: 31 }}
      />,
    )
    const select = screen.getByLabelText('Lembrete de depósito')
    expect(select).toHaveValue('31')
    await userEvent.selectOptions(select, 'Sem lembrete')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ reminder_day: null }))
  })
})
