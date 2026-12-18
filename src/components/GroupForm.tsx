import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, ErrorBox, Field, Input, Select, TextArea } from './ui'
import { Check } from 'lucide-react'
import { GROUP_COLORS, GROUP_ICONS, GROUP_ICON_KEYS, colorClasses } from '@/lib/colors'
import { maskBRL, parseBRLToCents, todayInBrasilia } from '@/lib/format'
import type { GroupInput } from '@/lib/api/groups'
import { REMINDER_DAYS } from '@/lib/reminders'

const schema = z.object({
  name: z.string().trim().min(1, 'Dê um nome para a caixinha.').max(60, 'Até 60 caracteres.'),
  description: z.string().max(280, 'Até 280 caracteres.'),
  goal: z.string().refine((v) => (parseBRLToCents(v) ?? 0) > 0, 'Digite uma meta maior que zero.'),
  target_date: z
    .string()
    .refine((v) => !v || v >= todayInBrasilia(), 'A data-alvo precisa ser hoje ou depois.'),
  icon: z.enum(GROUP_ICON_KEYS as [string, ...string[]]),
  color: z.enum(GROUP_COLORS),
  reminder_day: z.string(),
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
      icon: initial?.icon && initial.icon in GROUP_ICONS ? initial.icon : 'piggy-bank',
      color: (initial?.color as Form['color']) ?? 'emerald',
      reminder_day: initial?.reminder_day ? String(initial.reminder_day) : '',
    },
  })
  const selectedIcon = watch('icon')
  const selectedColor = watch('color')

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={handleSubmit((v) =>
        onSubmit({
          name: v.name.trim(),
          description: v.description.trim() || null,
          goal_cents: parseBRLToCents(v.goal)!,
          target_date: v.target_date || null,
          icon: v.icon,
          color: v.color,
          reminder_day: v.reminder_day ? Number(v.reminder_day) : null,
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
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-zinc-400">
                R$
              </span>
              <Input
                id="goal"
                inputMode="numeric"
                placeholder="0,00"
                className="num pl-11"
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
        label="Lembrete de depósito"
        htmlFor="reminder_day"
        hint="A partir desse dia, quem ainda não depositou no mês recebe um aviso. Em meses mais curtos vale o último dia."
      >
        <Select id="reminder_day" {...register('reminder_day')}>
          <option value="">Sem lembrete</option>
          {REMINDER_DAYS.map((d) => (
            <option key={d} value={String(d)}>
              Todo dia {d}
            </option>
          ))}
        </Select>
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
      <Field label="Ícone">
        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <div className="grid grid-cols-6 gap-2">
              {GROUP_ICON_KEYS.map((key) => {
                const { icon: Icon, label } = GROUP_ICONS[key]
                const active = selectedIcon === key
                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => field.onChange(key)}
                    aria-label={label}
                    title={label}
                    aria-pressed={active}
                    className={`flex aspect-square items-center justify-center rounded-xl border transition ${
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </button>
                )
              })}
            </div>
          )}
        />
      </Field>
      <Field label="Cor">
        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2.5">
              {GROUP_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => field.onChange(c)}
                  aria-label={colorClasses[c].label}
                  title={colorClasses[c].label}
                  aria-pressed={selectedColor === c}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${colorClasses[c].swatch} ${
                    selectedColor === c ? 'ring-2 ring-offset-2 ' + colorClasses[c].ring : ''
                  }`}
                >
                  {selectedColor === c && <Check className="h-4 w-4" strokeWidth={3} />}
                </button>
              ))}
            </div>
          )}
        />
      </Field>
      {error ? <ErrorBox error={error} /> : null}
      <Button type="submit" size="lg" full loading={formState.isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
