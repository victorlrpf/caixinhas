/** Traduz erros comuns do Supabase para português */
export function errorMessage(error: unknown): string {
  const msg =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : 'Algo deu errado.'
  const map: Record<string, string> = {
    'Invalid login credentials': 'E-mail ou senha incorretos.',
    'Email not confirmed': 'Confirme seu e-mail pelo link que enviamos antes de entrar.',
    'User already registered': 'Já existe uma conta com esse e-mail.',
    'Failed to fetch': 'Sem conexão com o servidor. Confira sua internet.',
    'New password should be different from the old password.':
      'A nova senha precisa ser diferente da atual.',
  }
  for (const [k, v] of Object.entries(map)) if (msg.includes(k)) return v
  if (/rate limit/i.test(msg))
    return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
  if (/Password should be at least/i.test(msg))
    return 'A senha precisa ter pelo menos 6 caracteres.'
  if (/row-level security/i.test(msg)) return 'Você não tem permissão para fazer isso.'
  return msg
}
