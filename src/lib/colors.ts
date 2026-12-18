export const GROUP_COLORS = [
  'emerald',
  'sky',
  'violet',
  'rose',
  'amber',
  'teal',
  'indigo',
  'slate',
] as const
export type GroupColor = (typeof GROUP_COLORS)[number]

/** Classes completas escritas por extenso para o Tailwind encontrar. */
export const colorClasses: Record<
  GroupColor,
  { bg: string; soft: string; text: string; bar: string; ring: string; label: string }
> = {
  emerald: {
    bg: 'bg-emerald-600',
    soft: 'bg-emerald-50',
    text: 'text-emerald-700',
    bar: 'bg-emerald-500',
    ring: 'ring-emerald-500',
    label: 'Verde',
  },
  sky: {
    bg: 'bg-sky-600',
    soft: 'bg-sky-50',
    text: 'text-sky-700',
    bar: 'bg-sky-500',
    ring: 'ring-sky-500',
    label: 'Azul',
  },
  violet: {
    bg: 'bg-violet-600',
    soft: 'bg-violet-50',
    text: 'text-violet-700',
    bar: 'bg-violet-500',
    ring: 'ring-violet-500',
    label: 'Roxo',
  },
  rose: {
    bg: 'bg-rose-600',
    soft: 'bg-rose-50',
    text: 'text-rose-700',
    bar: 'bg-rose-500',
    ring: 'ring-rose-500',
    label: 'Rosa',
  },
  amber: {
    bg: 'bg-amber-500',
    soft: 'bg-amber-50',
    text: 'text-amber-700',
    bar: 'bg-amber-500',
    ring: 'ring-amber-500',
    label: 'Amarelo',
  },
  teal: {
    bg: 'bg-teal-600',
    soft: 'bg-teal-50',
    text: 'text-teal-700',
    bar: 'bg-teal-500',
    ring: 'ring-teal-500',
    label: 'Turquesa',
  },
  indigo: {
    bg: 'bg-indigo-600',
    soft: 'bg-indigo-50',
    text: 'text-indigo-700',
    bar: 'bg-indigo-500',
    ring: 'ring-indigo-500',
    label: 'Anil',
  },
  slate: {
    bg: 'bg-slate-700',
    soft: 'bg-slate-100',
    text: 'text-slate-700',
    bar: 'bg-slate-500',
    ring: 'ring-slate-500',
    label: 'Cinza',
  },
}

export function colorOf(color: string | null | undefined) {
  return colorClasses[(color as GroupColor) in colorClasses ? (color as GroupColor) : 'emerald']
}

export const EMOJIS = ['🐷', '✈️', '🏖️', '🎁', '🏠', '🚗', '🎓', '💍', '🎉', '🍕', '⚽', '💰']
