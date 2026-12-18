import type { LucideIcon } from 'lucide-react'
import {
  Car,
  Gem,
  Gift,
  GraduationCap,
  House,
  PartyPopper,
  PiggyBank,
  Pizza,
  Plane,
  TreePalm,
  Trophy,
  Wallet,
} from 'lucide-react'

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

export type ColorSet = {
  label: string
  swatch: string
  soft: string
  text: string
  bar: string
  ring: string
  gradient: string
  stroke: string
  /** preenchimento da área do gráfico de evolução */
  fill: string
}

/** Classes completas escritas por extenso para o Tailwind encontrar. */
export const colorClasses: Record<GroupColor, ColorSet> = {
  emerald: {
    label: 'Verde',
    swatch: 'bg-emerald-500',
    soft: 'bg-emerald-50 text-emerald-700',
    text: 'text-emerald-700',
    bar: 'bg-emerald-500',
    ring: 'ring-emerald-500',
    gradient: 'from-emerald-500 to-teal-700',
    stroke: 'stroke-emerald-500',
    fill: 'fill-emerald-500',
  },
  sky: {
    label: 'Azul',
    swatch: 'bg-sky-500',
    soft: 'bg-sky-50 text-sky-700',
    text: 'text-sky-700',
    bar: 'bg-sky-500',
    ring: 'ring-sky-500',
    gradient: 'from-sky-500 to-blue-700',
    stroke: 'stroke-sky-500',
    fill: 'fill-sky-500',
  },
  violet: {
    label: 'Roxo',
    swatch: 'bg-violet-500',
    soft: 'bg-violet-50 text-violet-700',
    text: 'text-violet-700',
    bar: 'bg-violet-500',
    ring: 'ring-violet-500',
    gradient: 'from-violet-500 to-purple-800',
    stroke: 'stroke-violet-500',
    fill: 'fill-violet-500',
  },
  rose: {
    label: 'Rosa',
    swatch: 'bg-rose-500',
    soft: 'bg-rose-50 text-rose-700',
    text: 'text-rose-700',
    bar: 'bg-rose-500',
    ring: 'ring-rose-500',
    gradient: 'from-rose-500 to-pink-700',
    stroke: 'stroke-rose-500',
    fill: 'fill-rose-500',
  },
  amber: {
    label: 'Laranja',
    swatch: 'bg-amber-500',
    soft: 'bg-amber-50 text-amber-700',
    text: 'text-amber-700',
    bar: 'bg-amber-500',
    ring: 'ring-amber-500',
    gradient: 'from-amber-500 to-orange-700',
    stroke: 'stroke-amber-500',
    fill: 'fill-amber-500',
  },
  teal: {
    label: 'Turquesa',
    swatch: 'bg-teal-500',
    soft: 'bg-teal-50 text-teal-700',
    text: 'text-teal-700',
    bar: 'bg-teal-500',
    ring: 'ring-teal-500',
    gradient: 'from-teal-500 to-cyan-800',
    stroke: 'stroke-teal-500',
    fill: 'fill-teal-500',
  },
  indigo: {
    label: 'Anil',
    swatch: 'bg-indigo-500',
    soft: 'bg-indigo-50 text-indigo-700',
    text: 'text-indigo-700',
    bar: 'bg-indigo-500',
    ring: 'ring-indigo-500',
    gradient: 'from-indigo-500 to-indigo-800',
    stroke: 'stroke-indigo-500',
    fill: 'fill-indigo-500',
  },
  slate: {
    label: 'Grafite',
    swatch: 'bg-zinc-700',
    soft: 'bg-zinc-100 text-zinc-700',
    text: 'text-zinc-700',
    bar: 'bg-zinc-700',
    ring: 'ring-zinc-700',
    gradient: 'from-zinc-700 to-zinc-950',
    stroke: 'stroke-zinc-700',
    fill: 'fill-zinc-700',
  },
}

export function colorOf(color: string | null | undefined): ColorSet {
  return color && Object.hasOwn(colorClasses, color)
    ? colorClasses[color as GroupColor]
    : colorClasses.emerald
}

export const GROUP_ICONS = {
  'piggy-bank': { icon: PiggyBank, label: 'Cofrinho' },
  plane: { icon: Plane, label: 'Viagem' },
  palmtree: { icon: TreePalm, label: 'Praia' },
  gift: { icon: Gift, label: 'Presente' },
  house: { icon: House, label: 'Casa' },
  car: { icon: Car, label: 'Carro' },
  'graduation-cap': { icon: GraduationCap, label: 'Estudos' },
  gem: { icon: Gem, label: 'Casamento' },
  'party-popper': { icon: PartyPopper, label: 'Festa' },
  pizza: { icon: Pizza, label: 'Comida' },
  trophy: { icon: Trophy, label: 'Esporte' },
  wallet: { icon: Wallet, label: 'Reserva' },
} satisfies Record<string, { icon: LucideIcon; label: string }>

export type GroupIconKey = keyof typeof GROUP_ICONS
export const GROUP_ICON_KEYS = Object.keys(GROUP_ICONS) as GroupIconKey[]

export function iconOf(key: string | null | undefined): LucideIcon {
  return key && Object.hasOwn(GROUP_ICONS, key) ? GROUP_ICONS[key as GroupIconKey].icon : PiggyBank
}
