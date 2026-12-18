import type { DepositWithAuthor } from './api/deposits'
import type { WithdrawalWithAuthor } from './api/withdrawals'

export type MovementKind = 'deposit' | 'withdrawal'

/** Depósito ou retirada, no mesmo formato para listas e histórico */
export type Movement = {
  kind: MovementKind
  id: string
  user_id: string
  day: string
  created_at: string
  amount_cents: number
  institution: string
  note: string | null
  author: { full_name: string; avatar_url: string | null } | null
}

export function fromDeposit(d: DepositWithAuthor): Movement {
  return {
    kind: 'deposit',
    id: d.id,
    user_id: d.user_id,
    day: d.deposited_on,
    created_at: d.created_at,
    amount_cents: d.amount_cents,
    institution: d.institution,
    note: d.note,
    author: d.author,
  }
}

export function fromWithdrawal(w: WithdrawalWithAuthor): Movement {
  return {
    kind: 'withdrawal',
    id: w.id,
    user_id: w.user_id,
    day: w.withdrawn_on,
    created_at: w.created_at,
    amount_cents: w.amount_cents,
    institution: w.institution,
    note: w.reason,
    author: w.author,
  }
}

/** Junta depósitos e retiradas, do mais recente para o mais antigo */
export function mergeMovements(
  deposits: DepositWithAuthor[] = [],
  withdrawals: WithdrawalWithAuthor[] = [],
): Movement[] {
  return [...deposits.map(fromDeposit), ...withdrawals.map(fromWithdrawal)].sort(
    (a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at),
  )
}

/** Valor com sinal: depósito soma, retirada desconta */
export function signedCents(m: Movement): number {
  return m.kind === 'deposit' ? m.amount_cents : -m.amount_cents
}

export function movementPath(groupId: string, m: Pick<Movement, 'kind' | 'id'>): string {
  return m.kind === 'deposit'
    ? `/caixinhas/${groupId}/depositos/${m.id}`
    : `/caixinhas/${groupId}/retiradas/${m.id}`
}

/** Quanto entrou, quanto saiu e o saldo de uma lista de movimentos */
export function summarizeMovements(list: Movement[]) {
  let deposited = 0
  let withdrawn = 0
  for (const m of list) {
    if (m.kind === 'deposit') deposited += m.amount_cents
    else withdrawn += m.amount_cents
  }
  return { deposited, withdrawn, net: deposited - withdrawn }
}

/** Agrupa por mês ("yyyy-mm"), mantendo a ordem em que os movimentos chegam */
export function groupByMonth(list: Movement[]): [string, Movement[]][] {
  const map = new Map<string, Movement[]>()
  for (const m of list) {
    const key = m.day.slice(0, 7)
    const bucket = map.get(key)
    if (bucket) bucket.push(m)
    else map.set(key, [m])
  }
  return Array.from(map.entries())
}
