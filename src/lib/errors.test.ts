import { describe, expect, it } from 'vitest'
import { errorMessage } from './errors'

describe('errorMessage', () => {
  it.each([
    ['Invalid login credentials', 'E-mail ou senha incorretos.'],
    ['Email not confirmed', 'Confirme seu e-mail pelo link que enviamos antes de entrar.'],
    ['User already registered', 'Já existe uma conta com esse e-mail.'],
    ['TypeError: Failed to fetch', 'Sem conexão com o servidor. Confira sua internet.'],
    [
      'Email rate limit exceeded',
      'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
    ],
    ['Password should be at least 6 characters.', 'A senha precisa ter pelo menos 6 caracteres.'],
    [
      'new row violates row-level security policy for table "deposits"',
      'Você não tem permissão para fazer isso.',
    ],
  ])('traduz "%s"', (input, expected) => {
    expect(errorMessage({ message: input })).toBe(expected)
  })

  it('aceita texto puro e objetos Error', () => {
    expect(errorMessage('Invalid login credentials')).toBe('E-mail ou senha incorretos.')
    expect(errorMessage(new Error('Email not confirmed'))).toMatch(/Confirme seu e-mail/)
  })

  it('mantém as mensagens do banco que já estão em português', () => {
    const msg = 'Você só pode tirar até R$ 10,00, que é o seu saldo nesta caixinha.'
    expect(errorMessage({ message: msg, code: 'P0001' })).toBe(msg)
  })

  it('tem uma mensagem genérica para erros sem texto', () => {
    expect(errorMessage(null)).toBe('Algo deu errado.')
    expect(errorMessage(undefined)).toBe('Algo deu errado.')
    expect(errorMessage(42)).toBe('Algo deu errado.')
  })
})
