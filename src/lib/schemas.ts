import { z } from 'zod'
import { formatCents, parseBRLToCents, todayInBrasilia } from './format'

/** Regras comuns: valor maior que zero, banco preenchido, dia até hoje (Brasília) */
const amountField = z
  .string()
  .refine((v) => (parseBRLToCents(v) ?? 0) > 0, 'Digite um valor a partir de R$ 0,01.')

const dayField = z
  .string()
  .min(1, 'Escolha o dia.')
  .refine((v) => v <= todayInBrasilia(), 'O dia não pode ser depois de hoje.')

const textUpTo280 = z.string().max(280, 'Até 280 caracteres.')

export const depositSchema = z.object({
  amount: amountField,
  institution: z
    .string()
    .trim()
    .min(1, 'Diga onde o dinheiro foi guardado.')
    .max(60, 'Até 60 caracteres.'),
  deposited_on: dayField,
  note: textUpTo280,
})
export type DepositFormValues = z.infer<typeof depositSchema>

/**
 * Formulário de retirada. `availableCents` é quanto a pessoa pode tirar (o saldo dela na
 * caixinha); null enquanto carrega, e aí o limite fica só no banco.
 */
export function makeWithdrawalSchema(availableCents: number | null) {
  return z.object({
    amount: amountField.refine(
      (v) => availableCents === null || (parseBRLToCents(v) ?? 0) <= availableCents,
      `Você só pode tirar até ${formatCents(Math.max(availableCents ?? 0, 0))}, que é o seu saldo aqui.`,
    ),
    institution: z
      .string()
      .trim()
      .min(1, 'Diga de onde o dinheiro saiu.')
      .max(60, 'Até 60 caracteres.'),
    withdrawn_on: dayField,
    reason: textUpTo280,
  })
}
export type WithdrawalFormValues = z.infer<ReturnType<typeof makeWithdrawalSchema>>
