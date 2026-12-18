/** Saldo de uma pessoa a partir dos totais por pessoa (view member_totals). Quem não aparece tem 0. */
export function balanceOf(
  totals: { user_id: string | null; total_cents: number | null }[],
  userId: string | undefined,
): number {
  if (!userId) return 0
  return totals.find((m) => m.user_id === userId)?.total_cents ?? 0
}

/**
 * Quanto a pessoa pode tirar ao editar uma retirada: o saldo atual mais o valor desta
 * retirada, que volta a ficar disponível. null enquanto o saldo carrega.
 */
export function limitWhenEditingWithdrawal(
  balanceCents: number | null,
  currentAmountCents: number,
): number | null {
  return balanceCents === null ? null : balanceCents + currentAmountCents
}

/** Soma o guardado e as metas das caixinhas que não estão arquivadas */
export function sumActiveGroups(
  groups: {
    archived_at: string | null
    goal_cents: number
    progress?: { total_cents: number | null } | null
  }[],
) {
  const active = groups.filter((g) => !g.archived_at)
  return {
    saved: active.reduce((s, g) => s + (g.progress?.total_cents ?? 0), 0),
    goal: active.reduce((s, g) => s + g.goal_cents, 0),
  }
}
