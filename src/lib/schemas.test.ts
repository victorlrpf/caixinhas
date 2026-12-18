import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { depositSchema, makeWithdrawalSchema } from './schemas'

/** Mensagens de erro por campo, ou {} se o formulário é válido */
function errorsOf(result: {
  success: boolean
  error?: { issues: { path: PropertyKey[]; message: string }[] }
}) {
  if (result.success) return {}
  const out: Record<string, string> = {}
  for (const issue of result.error!.issues) out[String(issue.path[0])] ??= issue.message
  return out
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-18T15:00:00Z')) // 18/12/2026, meio-dia em Brasília
})
afterEach(() => {
  vi.useRealTimers()
})

const validDeposit = {
  amount: '150,00',
  institution: 'Nubank',
  deposited_on: '2026-12-18',
  note: '',
}

describe('formulário de depósito', () => {
  it('aceita um depósito válido', () => {
    expect(errorsOf(depositSchema.safeParse(validDeposit))).toEqual({})
  })

  describe('valor', () => {
    it.each(['', '0,00', 'R$ ', 'abc'])('recusa %j', (amount) => {
      expect(errorsOf(depositSchema.safeParse({ ...validDeposit, amount })).amount).toBe(
        'Digite um valor a partir de R$ 0,01.',
      )
    })

    it('aceita o mínimo de R$ 0,01', () => {
      expect(errorsOf(depositSchema.safeParse({ ...validDeposit, amount: '0,01' }))).toEqual({})
    })
  })

  describe('banco', () => {
    it('é obrigatório', () => {
      expect(
        errorsOf(depositSchema.safeParse({ ...validDeposit, institution: '' })).institution,
      ).toBe('Diga onde o dinheiro foi guardado.')
    })

    it('só espaços não vale', () => {
      expect(
        errorsOf(depositSchema.safeParse({ ...validDeposit, institution: '   ' })).institution,
      ).toBe('Diga onde o dinheiro foi guardado.')
    })

    it('aceita até 60 caracteres e tira espaços das pontas', () => {
      const r = depositSchema.safeParse({ ...validDeposit, institution: `  ${'a'.repeat(60)}  ` })
      expect(r.success && r.data.institution).toBe('a'.repeat(60))
      expect(
        errorsOf(depositSchema.safeParse({ ...validDeposit, institution: 'a'.repeat(61) }))
          .institution,
      ).toBe('Até 60 caracteres.')
    })

    it('aceita qualquer texto, não só os bancos da lista', () => {
      expect(
        errorsOf(depositSchema.safeParse({ ...validDeposit, institution: 'Cofrinho do quarto' })),
      ).toEqual({})
    })
  })

  describe('dia', () => {
    it('é obrigatório', () => {
      expect(
        errorsOf(depositSchema.safeParse({ ...validDeposit, deposited_on: '' })).deposited_on,
      ).toBe('Escolha o dia.')
    })

    it('aceita hoje e dias passados', () => {
      for (const day of ['2026-12-18', '2026-12-17', '2020-01-01']) {
        expect(errorsOf(depositSchema.safeParse({ ...validDeposit, deposited_on: day }))).toEqual(
          {},
        )
      }
    })

    it('recusa dia futuro', () => {
      expect(
        errorsOf(depositSchema.safeParse({ ...validDeposit, deposited_on: '2026-12-19' }))
          .deposited_on,
      ).toBe('O dia não pode ser depois de hoje.')
    })

    it('"hoje" segue o horário de Brasília', () => {
      // 23h do dia 18 em Brasília já é dia 19 em UTC: dia 19 ainda é futuro
      vi.setSystemTime(new Date('2026-12-19T02:00:00Z'))
      expect(
        errorsOf(depositSchema.safeParse({ ...validDeposit, deposited_on: '2026-12-19' }))
          .deposited_on,
      ).toBe('O dia não pode ser depois de hoje.')
    })
  })

  it('observação tem até 280 caracteres', () => {
    expect(errorsOf(depositSchema.safeParse({ ...validDeposit, note: 'a'.repeat(280) }))).toEqual(
      {},
    )
    expect(errorsOf(depositSchema.safeParse({ ...validDeposit, note: 'a'.repeat(281) })).note).toBe(
      'Até 280 caracteres.',
    )
  })
})

const validWithdrawal = {
  amount: '50,00',
  institution: 'Inter',
  withdrawn_on: '2026-12-18',
  reason: '',
}

describe('formulário de retirada', () => {
  it('aceita uma retirada dentro do saldo', () => {
    expect(errorsOf(makeWithdrawalSchema(10000).safeParse(validWithdrawal))).toEqual({})
  })

  describe('limite de saldo', () => {
    it('aceita tirar exatamente o saldo', () => {
      expect(
        errorsOf(makeWithdrawalSchema(10000).safeParse({ ...validWithdrawal, amount: '100,00' })),
      ).toEqual({})
    })

    it('recusa um centavo acima do saldo e mostra o saldo na mensagem', () => {
      const msg = errorsOf(
        makeWithdrawalSchema(10000).safeParse({ ...validWithdrawal, amount: '100,01' }),
      ).amount
      expect(msg?.replace(/\s/g, ' ')).toBe(
        'Você só pode tirar até R$ 100,00, que é o seu saldo aqui.',
      )
    })

    it('com saldo zero, nada pode ser tirado', () => {
      expect(
        errorsOf(makeWithdrawalSchema(0).safeParse({ ...validWithdrawal, amount: '0,01' })).amount,
      ).toMatch(/Você só pode tirar até R\$\s0,00/)
    })

    it('saldo negativo aparece como R$ 0,00 na mensagem', () => {
      expect(
        errorsOf(makeWithdrawalSchema(-500).safeParse({ ...validWithdrawal, amount: '1,00' }))
          .amount,
      ).toMatch(/Você só pode tirar até R\$\s0,00/)
    })

    it('enquanto o saldo carrega, o limite fica só no banco', () => {
      expect(
        errorsOf(makeWithdrawalSchema(null).safeParse({ ...validWithdrawal, amount: '9.999,99' })),
      ).toEqual({})
    })
  })

  it('valor vazio ou zero continua recusado', () => {
    expect(
      errorsOf(makeWithdrawalSchema(10000).safeParse({ ...validWithdrawal, amount: '0,00' }))
        .amount,
    ).toBe('Digite um valor a partir de R$ 0,01.')
  })

  it('pede de onde o dinheiro saiu', () => {
    expect(
      errorsOf(makeWithdrawalSchema(10000).safeParse({ ...validWithdrawal, institution: ' ' }))
        .institution,
    ).toBe('Diga de onde o dinheiro saiu.')
  })

  it('recusa dia futuro', () => {
    expect(
      errorsOf(
        makeWithdrawalSchema(10000).safeParse({ ...validWithdrawal, withdrawn_on: '2026-12-25' }),
      ).withdrawn_on,
    ).toBe('O dia não pode ser depois de hoje.')
  })

  it('motivo é opcional e tem até 280 caracteres', () => {
    const schema = makeWithdrawalSchema(10000)
    expect(errorsOf(schema.safeParse({ ...validWithdrawal, reason: '' }))).toEqual({})
    expect(errorsOf(schema.safeParse({ ...validWithdrawal, reason: 'a'.repeat(281) })).reason).toBe(
      'Até 280 caracteres.',
    )
  })
})
