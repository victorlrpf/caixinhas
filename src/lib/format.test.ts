import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  formatCents,
  formatDay,
  formatMonth,
  maskBRL,
  monthRange,
  parseBRLToCents,
  todayInBrasilia,
} from './format'

// O Intl usa espaço fino (U+00A0) entre "R$" e o número; normaliza para comparar
const plain = (s: string) => s.replace(/\s/g, ' ')

describe('formatCents', () => {
  it('formata centavos como reais', () => {
    expect(plain(formatCents(123456))).toBe('R$ 1.234,56')
    expect(plain(formatCents(5))).toBe('R$ 0,05')
    expect(plain(formatCents(100))).toBe('R$ 1,00')
  })

  it('trata null e undefined como zero', () => {
    expect(plain(formatCents(null))).toBe('R$ 0,00')
    expect(plain(formatCents(undefined))).toBe('R$ 0,00')
  })

  it('mostra valores negativos com sinal', () => {
    expect(plain(formatCents(-2500))).toBe('-R$ 25,00')
  })

  it('formata valores grandes com separador de milhar', () => {
    expect(plain(formatCents(123456789))).toBe('R$ 1.234.567,89')
  })
})

describe('parseBRLToCents', () => {
  it('lê valores com máscara, com e sem R$', () => {
    expect(parseBRLToCents('1.234,56')).toBe(123456)
    expect(parseBRLToCents('R$ 1.234,56')).toBe(123456)
    expect(parseBRLToCents('0,01')).toBe(1)
  })

  it('ignora tudo que não é dígito', () => {
    expect(parseBRLToCents(' 12a3 ')).toBe(123)
  })

  it('devolve null quando não há dígitos', () => {
    expect(parseBRLToCents('')).toBeNull()
    expect(parseBRLToCents('R$ ,')).toBeNull()
  })

  it('devolve null para números grandes demais para guardar sem erro de arredondamento', () => {
    expect(parseBRLToCents('99999999999999999999')).toBeNull()
  })
})

describe('maskBRL', () => {
  it('formata enquanto a pessoa digita, da direita para a esquerda', () => {
    expect(maskBRL('1')).toBe('0,01')
    expect(maskBRL('12')).toBe('0,12')
    expect(maskBRL('123')).toBe('1,23')
    expect(maskBRL('123456')).toBe('1.234,56')
  })

  it('reformata um valor já mascarado com um dígito a mais', () => {
    expect(maskBRL('1.234,567')).toBe('12.345,67')
  })

  it('apagar tudo deixa o campo vazio', () => {
    expect(maskBRL('')).toBe('')
    expect(maskBRL('R$ ')).toBe('')
  })

  it('ignora dígitos além do limite em vez de apagar o campo', () => {
    const max = '9'.repeat(13)
    expect(maskBRL(max)).toBe('99.999.999.999,99')
    expect(maskBRL(max + '9')).toBe('99.999.999.999,99')
    expect(maskBRL('9'.repeat(25))).toBe('99.999.999.999,99')
  })

  it('volta ao mesmo valor ao ler de novo', () => {
    for (const cents of [1, 99, 100, 123456, 1000000]) {
      expect(parseBRLToCents(maskBRL(String(cents)))).toBe(cents)
    }
  })
})

describe('formatDay e formatMonth', () => {
  it('formata o dia em português', () => {
    expect(formatDay('2026-12-18')).toBe('18 de dez de 2026')
    expect(formatDay('2026-03-05', "d 'de' MMM")).toBe('5 de mar')
  })

  it('não muda o dia por causa do fuso horário', () => {
    expect(formatDay('2026-01-01', 'dd/MM/yyyy')).toBe('01/01/2026')
    expect(formatDay('2026-12-31', 'dd/MM/yyyy')).toBe('31/12/2026')
  })

  it('formata o mês com a primeira letra maiúscula', () => {
    expect(formatMonth('2026-12-01')).toBe('Dezembro de 2026')
    expect(formatMonth('2027-03-01')).toBe('Março de 2027')
  })
})

describe('todayInBrasilia', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('usa o dia de Brasília, não o de UTC', () => {
    vi.useFakeTimers()
    // 01:30 em UTC do dia 19 ainda é 22:30 do dia 18 em Brasília
    vi.setSystemTime(new Date('2026-12-19T01:30:00Z'))
    expect(todayInBrasilia()).toBe('2026-12-18')
    // 03:00 em UTC já é meia-noite em Brasília
    vi.setSystemTime(new Date('2026-12-19T03:00:00Z'))
    expect(todayInBrasilia()).toBe('2026-12-19')
  })

  it('devolve no formato yyyy-mm-dd', () => {
    expect(todayInBrasilia()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('monthRange', () => {
  it('devolve o primeiro dia do mês e do mês seguinte', () => {
    expect(monthRange('2026-09')).toEqual(['2026-09-01', '2026-10-01'])
    expect(monthRange('2026-02')).toEqual(['2026-02-01', '2026-03-01'])
  })

  it('vira o ano em dezembro', () => {
    expect(monthRange('2026-12')).toEqual(['2026-12-01', '2027-01-01'])
  })
})
