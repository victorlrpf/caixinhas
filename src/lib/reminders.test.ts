import { describe, expect, it } from 'vitest'
import {
  REMINDER_DAYS,
  isReminderPending,
  monthNameOf,
  reminderDayLabel,
  reminderDueOn,
  reminderMessage,
} from './reminders'
import { makeReminder } from '@/test/factories'

describe('dia do lembrete', () => {
  it('oferece os dias de 1 a 31', () => {
    expect(REMINDER_DAYS[0]).toBe(1)
    expect(REMINDER_DAYS.at(-1)).toBe(31)
  })

  it('usa o último dia do mês quando o mês é mais curto', () => {
    expect(reminderDueOn(10, '2026-12-01')).toBe('2026-12-10')
    expect(reminderDueOn(31, '2027-02-01')).toBe('2027-02-28')
    expect(reminderDueOn(30, '2028-02')).toBe('2028-02-29')
    expect(reminderDueOn(31, '2027-04-15')).toBe('2027-04-30')
  })

  it('texto do dia', () => {
    expect(reminderDayLabel(null)).toBe('Sem lembrete')
    expect(reminderDayLabel(10)).toBe('Lembrete todo dia 10')
    expect(reminderDayLabel(31)).toBe('Lembrete todo dia 31 (ou o último dia do mês)')
  })
})

describe('lembrete pendente', () => {
  const today = '2026-12-18'

  it('pendente quando passou do dia e a pessoa não depositou no mês', () => {
    expect(isReminderPending(makeReminder(), today)).toBe(true)
    expect(isReminderPending(makeReminder({ due_on: today }), today)).toBe(true)
  })

  it('não pendente antes do dia, depois do depósito, com a meta batida ou em outro mês', () => {
    expect(isReminderPending(makeReminder({ due_on: '2026-12-20' }), today)).toBe(false)
    expect(isReminderPending(makeReminder({ deposited_this_month: true }), today)).toBe(false)
    expect(isReminderPending(makeReminder({ goal_reached: true }), today)).toBe(false)
    expect(isReminderPending(makeReminder({ due_on: null }), today)).toBe(false)
    // dados de um mês que já virou (aba aberta desde o mês passado)
    expect(isReminderPending(makeReminder(), '2027-01-02')).toBe(false)
  })

  it('mensagem no dia e depois do dia', () => {
    expect(reminderMessage(makeReminder({ due_on: today }), today)).toBe(
      'Hoje é o dia combinado para depositar. Você ainda não registrou depósito em dezembro.',
    )
    expect(reminderMessage(makeReminder(), today)).toBe(
      'Você ainda não registrou depósito em dezembro. O dia combinado era 10.',
    )
  })

  it('nome do mês', () => {
    expect(monthNameOf('2027-03-01')).toBe('março')
  })
})
