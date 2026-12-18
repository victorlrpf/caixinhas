import { useMemo } from 'react'
import { useDeposits } from './useDeposits'
import { useWithdrawals } from './useWithdrawals'
import { mergeMovements, type MovementKind } from '@/lib/movements'
import type { DepositFilters } from '@/lib/api/deposits'

/** Depósitos e retiradas de uma caixinha, juntos e em ordem */
export function useMovements(
  groupId: string | undefined,
  filters: DepositFilters & { kind?: MovementKind } = {},
  limit?: number,
) {
  const { kind, ...rest } = filters
  const deposits = useDeposits(kind === 'withdrawal' ? undefined : groupId, rest, limit)
  const withdrawals = useWithdrawals(kind === 'deposit' ? undefined : groupId, rest, limit)

  const data = useMemo(() => {
    if (deposits.isLoading || withdrawals.isLoading) return undefined
    const list = mergeMovements(
      kind === 'withdrawal' ? [] : deposits.data,
      kind === 'deposit' ? [] : withdrawals.data,
    )
    return limit ? list.slice(0, limit) : list
  }, [deposits.data, withdrawals.data, deposits.isLoading, withdrawals.isLoading, kind, limit])

  return {
    data,
    isLoading: deposits.isLoading || withdrawals.isLoading,
    error: deposits.error ?? withdrawals.error,
    refetch: () => {
      deposits.refetch()
      withdrawals.refetch()
    },
  }
}
