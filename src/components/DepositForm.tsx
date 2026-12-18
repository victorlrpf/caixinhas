import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Info } from 'lucide-react'
import { Button, ErrorBox, Field, Input, Notice, TextArea } from './ui'
import { COMMON_INSTITUTIONS, type DepositInput } from '@/lib/api/deposits'
import { maskBRL, parseBRLToCents, todayInBrasilia } from '@/lib/format'

const schema = z.object({
  amount: z
    .string()
    .refine((v) => (parseBRLToCents(v) ?? 0) > 0, 'Digite um valor a partir de R$ 0,01.'),
  institution: z
    .string()
    .trim()
    .min(1, 'Diga onde o dinheiro foi guardado.')
    .max(60, 'Até 60 caracteres.'),
  deposited_on: z
    .string()
    .min(1, 'Escolha o dia.')
    .refine((v) => v <= todayInBrasilia(), 'O dia não pode ser depois de hoje.'),
  note: z.string().max(280, 'Até 280 caracteres.'),
})
type Form = z.infer<typeof schema>

export function DepositForm({
  initial,
  submitLabel,
  onSubmit,
  error,
}: {
  initial?: Partial<DepositInput>
  submitLabel: string
  onSubmit: (input: DepositInput) => Promise<unknown>
  error?: unknown
}) {
  const { register, handleSubmit, control, setValue, watch, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: initial?.amount_cents ? maskBRL(String(initial.amount_cents)) : '',
      institution: initial?.institution ?? '',
      deposited_on: initial?.deposited_on ?? todayInBrasilia(),
      note: initial?.note ?? '',
    },
  })
  const institution = watch('institution')

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit((v) =>
        onSubmit({
          amount_cents: parseBRLToCents(v.amount)!,
          institution: v.institution.trim(),
          deposited_on: v.deposited_on,
          note: v.note.trim() || null,
        }),
      )}
    >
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
                autoFocus={!initial}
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
        label="Onde você guardou"
        htmlFor="institution"
        hint="Escolha um banco ou digite outro (ex.: cofrinho em casa)."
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
      <Field label="Dia" htmlFor="deposited_on" error={formState.errors.deposited_on?.message}>
        <Input
          id="deposited_on"
          type="date"
          max={todayInBrasilia()}
          {...register('deposited_on')}
        />
      </Field>
      <Field label="Observação (opcional)" htmlFor="note" error={formState.errors.note?.message}>
        <TextArea id="note" placeholder="Ex.: parte do 13º" {...register('note')} />
      </Field>
      <Notice icon={Info}>
        O app só registra o depósito: o dinheiro fica na sua conta, e ninguém confere saldo em
        banco.
      </Notice>
      {error ? <ErrorBox error={error} /> : null}
      <Button type="submit" size="lg" full loading={formState.isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
