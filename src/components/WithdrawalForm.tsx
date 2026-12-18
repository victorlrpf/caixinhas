import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Info, Wallet } from 'lucide-react'
import { Button, ErrorBox, Field, Input, Notice, TextArea } from './ui'
import { COMMON_INSTITUTIONS } from '@/lib/api/deposits'
import type { WithdrawalInput } from '@/lib/api/withdrawals'
import { formatCents, maskBRL, parseBRLToCents, todayInBrasilia } from '@/lib/format'

function makeSchema(availableCents: number | null) {
  return z.object({
    amount: z
      .string()
      .refine((v) => (parseBRLToCents(v) ?? 0) > 0, 'Digite um valor a partir de R$ 0,01.')
      .refine(
        (v) => availableCents === null || (parseBRLToCents(v) ?? 0) <= availableCents,
        `Você só pode tirar até ${formatCents(availableCents ?? 0)}, que é o seu saldo aqui.`,
      ),
    institution: z
      .string()
      .trim()
      .min(1, 'Diga de onde o dinheiro saiu.')
      .max(60, 'Até 60 caracteres.'),
    withdrawn_on: z
      .string()
      .min(1, 'Escolha o dia.')
      .refine((v) => v <= todayInBrasilia(), 'O dia não pode ser depois de hoje.'),
    reason: z.string().max(280, 'Até 280 caracteres.'),
  })
}
type Form = z.infer<ReturnType<typeof makeSchema>>

export function WithdrawalForm({
  initial,
  availableCents,
  submitLabel,
  onSubmit,
  error,
}: {
  initial?: Partial<WithdrawalInput>
  /** Quanto a pessoa pode tirar (saldo dela na caixinha). null = ainda carregando */
  availableCents: number | null
  submitLabel: string
  onSubmit: (input: WithdrawalInput) => Promise<unknown>
  error?: unknown
}) {
  const { register, handleSubmit, control, setValue, watch, formState } = useForm<Form>({
    resolver: zodResolver(makeSchema(availableCents)),
    defaultValues: {
      amount: initial?.amount_cents ? maskBRL(String(initial.amount_cents)) : '',
      institution: initial?.institution ?? '',
      withdrawn_on: initial?.withdrawn_on ?? todayInBrasilia(),
      reason: initial?.reason ?? '',
    },
  })
  const institution = watch('institution')
  const nothingToWithdraw = availableCents !== null && availableCents <= 0

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit((v) =>
        onSubmit({
          amount_cents: parseBRLToCents(v.amount)!,
          institution: v.institution.trim(),
          withdrawn_on: v.withdrawn_on,
          reason: v.reason.trim() || null,
        }),
      )}
    >
      <div className="flex items-center justify-between rounded-xl bg-zinc-100 px-4 py-3 text-sm">
        <span className="flex items-center gap-2 text-zinc-600">
          <Wallet className="h-4 w-4" /> Você pode tirar até
        </span>
        <span className="num font-semibold">
          {availableCents === null ? '...' : formatCents(Math.max(availableCents, 0))}
        </span>
      </div>
      {nothingToWithdraw && (
        <Notice tone="warning" icon={Info}>
          Você ainda não tem saldo nesta caixinha. Cada pessoa só tira o que ela mesma guardou.
        </Notice>
      )}
      <Field label="Valor" htmlFor="amount" error={formState.errors.amount?.message}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-lg font-medium text-zinc-400">
                R$
              </span>
              <Input
                id="amount"
                inputMode="numeric"
                placeholder="0,00"
                autoFocus={!initial && !nothingToWithdraw}
                disabled={nothingToWithdraw}
                className="num h-16 pl-12 text-2xl font-semibold tracking-tight"
                value={field.value}
                onChange={(e) => field.onChange(maskBRL(e.target.value))}
                onBlur={field.onBlur}
              />
            </div>
          )}
        />
      </Field>
      <Field
        label="De onde saiu"
        htmlFor="institution"
        hint="O banco ou lugar de onde você tirou o dinheiro."
        error={formState.errors.institution?.message}
      >
        <Input
          id="institution"
          list="institutions"
          placeholder="Ex.: Nubank"
          {...register('institution')}
        />
        <datalist id="institutions">
          {COMMON_INSTITUTIONS.map((i) => (
            <option key={i} value={i} />
          ))}
        </datalist>
        <div className="flex flex-wrap gap-1.5 pt-1.5">
          {COMMON_INSTITUTIONS.slice(0, 6).map((i) => (
            <button
              type="button"
              key={i}
              onClick={() => setValue('institution', i, { shouldValidate: true })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                institution === i
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
              }`}
            >
              {i}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Dia" htmlFor="withdrawn_on" error={formState.errors.withdrawn_on?.message}>
        <Input
          id="withdrawn_on"
          type="date"
          max={todayInBrasilia()}
          {...register('withdrawn_on')}
        />
      </Field>
      <Field label="Motivo (opcional)" htmlFor="reason" error={formState.errors.reason?.message}>
        <TextArea id="reason" placeholder="Ex.: pagar a passagem" {...register('reason')} />
      </Field>
      <Notice icon={Info}>
        A retirada desconta na hora do total da caixinha e do seu saldo. O app só registra: ninguém
        confere saldo em banco.
      </Notice>
      {error ? <ErrorBox error={error} /> : null}
      <Button
        type="submit"
        size="lg"
        full
        loading={formState.isSubmitting}
        disabled={nothingToWithdraw || availableCents === null}
      >
        {submitLabel}
      </Button>
    </form>
  )
}
