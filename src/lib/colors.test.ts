import { describe, expect, it } from 'vitest'
import { PiggyBank, Plane } from 'lucide-react'
import { colorClasses, colorOf, GROUP_COLORS, GROUP_ICON_KEYS, iconOf } from './colors'

describe('cores e ícones das caixinhas', () => {
  it('toda cor da lista tem classes', () => {
    for (const c of GROUP_COLORS) expect(colorClasses[c].bar).toBeTruthy()
  })

  it('cor desconhecida ou vazia cai no verde', () => {
    expect(colorOf('sky')).toBe(colorClasses.sky)
    expect(colorOf('roxo-neon')).toBe(colorClasses.emerald)
    expect(colorOf(null)).toBe(colorClasses.emerald)
    expect(colorOf('toString')).toBe(colorClasses.emerald)
  })

  it('ícone desconhecido ou vazio cai no cofrinho', () => {
    expect(iconOf('plane')).toBe(Plane)
    expect(iconOf('🏠')).toBe(PiggyBank)
    expect(iconOf(undefined)).toBe(PiggyBank)
    expect(iconOf('constructor')).toBe(PiggyBank)
    expect(GROUP_ICON_KEYS).toContain('house')
  })
})
