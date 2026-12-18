import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, ErrorBox, Field, Input, TextArea } from './ui'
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
      className="space-y-4"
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
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500">
                R$
              </span>
              <Input
                id="amount"
                inputMode="numeric"
                placeholder="0,00"
                autoFocus={!initial}
                className="pl-10 text-lg font-semibold"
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
        <div className="flex flex-wrap gap-2 pt-1">
          {COMMON_INSTITUTIONS.slice(0, 6).map((i) => (
            <button
              type="button"
              key={i}
              onClick={() => setValue('institution', i, { shouldValidate: true })}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                institution === i ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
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
      <p className="text-xs text-slate-500">
        O app só registra o depósito: o dinheiro fica na sua conta, e ninguém confere saldo em
        banco.
      </p>
      {error ? <ErrorBox error={error} /> : null}
      <Button type="submit" full loading={formState.isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
