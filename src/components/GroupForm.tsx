import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, ErrorBox, Field, Input, TextArea } from './ui'
import { EMOJIS, GROUP_COLORS, colorClasses } from '@/lib/colors'
import { maskBRL, parseBRLToCents, todayInBrasilia } from '@/lib/format'
import type { GroupInput } from '@/lib/api/groups'

const schema = z.object({
  name: z.string().trim().min(1, 'Dê um nome para a caixinha.').max(60, 'Até 60 caracteres.'),
  description: z.string().max(280, 'Até 280 caracteres.'),
  goal: z.string().refine((v) => (parseBRLToCents(v) ?? 0) > 0, 'Digite uma meta maior que zero.'),
  target_date: z
    .string()
    .refine((v) => !v || v >= todayInBrasilia(), 'A data-alvo precisa ser hoje ou depois.'),
  emoji: z.string().min(1),
  color: z.enum(GROUP_COLORS),
})
type Form = z.infer<typeof schema>

export function GroupForm({
  initial,
  submitLabel,
  onSubmit,
  error,
}: {
  initial?: Partial<GroupInput>
  submitLabel: string
  onSubmit: (input: GroupInput) => Promise<unknown>
  error?: unknown
}) {
  const { register, handleSubmit, control, watch, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      description: initial?.description ?? '',
      goal: initial?.goal_cents ? maskBRL(String(initial.goal_cents)) : '',
      target_date: initial?.target_date ?? '',
      emoji: initial?.emoji ?? '🐷',
      color: (initial?.color as Form['color']) ?? 'emerald',
    },
  })
  const selectedEmoji = watch('emoji')
  const selectedColor = watch('color')

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((v) =>
        onSubmit({
          name: v.name.trim(),
          description: v.description.trim() || null,
          goal_cents: parseBRLToCents(v.goal)!,
          target_date: v.target_date || null,
          emoji: v.emoji,
          color: v.color,
        }),
      )}
    >
      <Field label="Nome" htmlFor="name" error={formState.errors.name?.message}>
        <Input id="name" placeholder="Ex.: Viagem para a praia" {...register('name')} />
      </Field>
      <Field label="Meta" htmlFor="goal" error={formState.errors.goal?.message}>
        <Controller
          control={control}
          name="goal"
          render={({ field }) => (
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500">
                R$
              </span>
              <Input
                id="goal"
                inputMode="numeric"
                placeholder="0,00"
                className="pl-10"
                value={field.value}
                onChange={(e) => field.onChange(maskBRL(e.target.value))}
                onBlur={field.onBlur}
              />
            </div>
          )}
        />
      </Field>
      <Field
        label="Data-alvo (opcional)"
        htmlFor="target_date"
        hint="Com data, o app mostra quanto guardar por mês."
        error={formState.errors.target_date?.message}
      >
        <Input id="target_date" type="date" min={todayInBrasilia()} {...register('target_date')} />
      </Field>
      <Field
        label="Descrição (opcional)"
        htmlFor="description"
        error={formState.errors.description?.message}
      >
        <TextArea
          id="description"
          placeholder="Para que é esse dinheiro?"
          {...register('description')}
        />
      </Field>
      <Field label="Emoji">
        <Controller
          control={control}
          name="emoji"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {EMOJIS.map((e) => (
                <button
                  type="button"
                  key={e}
                  onClick={() => field.onChange(e)}
                  aria-label={`Emoji ${e}`}
                  aria-pressed={selectedEmoji === e}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${
                    selectedEmoji === e ? 'bg-emerald-100 ring-2 ring-emerald-500' : 'bg-slate-100'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        />
      </Field>
      <Field label="Cor">
        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <div className="flex flex-wrap gap-3">
              {GROUP_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => field.onChange(c)}
                  aria-label={colorClasses[c].label}
                  aria-pressed={selectedColor === c}
                  className={`h-9 w-9 rounded-full ${colorClasses[c].bg} ${
                    selectedColor === c ? 'ring-4 ring-offset-2 ' + colorClasses[c].ring : ''
                  }`}
                />
              ))}
            </div>
          )}
        />
      </Field>
      {error ? <ErrorBox error={error} /> : null}
      <Button type="submit" full loading={formState.isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
