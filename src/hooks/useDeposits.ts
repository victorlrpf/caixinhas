import { useQuery } from '@tanstack/react-query'
import { getDeposit, listDeposits, type DepositFilters } from '@/lib/api/deposits'

export function useDeposits(
  groupId: string | undefined,
  filters: DepositFilters = {},
  limit?: number,
) {
  return useQuery({
    queryKey: ['deposits', groupId, filters, limit],
    queryFn: () => listDeposits(groupId!, filters, limit),
    enabled: !!groupId,
  })
}

export function useDeposit(groupId: string | undefined, id: string | undefined) {
  return useQuery({
    queryKey: ['deposits', groupId, 'one', id],
    queryFn: () => getDeposit(id!),
    enabled: !!id,
  })
}
