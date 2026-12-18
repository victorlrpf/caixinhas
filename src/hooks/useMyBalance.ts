import { useAuth } from './useAuth'
import { useMemberTotals } from './useGroups'
import { balanceOf } from '@/lib/balance'

/** Saldo de quem está logado numa caixinha (depósitos menos retiradas). null enquanto carrega */
export function useMyBalance(groupId: string | undefined): number | null {
  const { user } = useAuth()
  const totals = useMemberTotals(groupId)
  if (!totals.data) return null
  return balanceOf(totals.data, user?.id)
}
