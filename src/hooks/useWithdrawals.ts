import { useMutation, useQuery } from '@tanstack/react-query'
import {
  createWithdrawal,
  deleteWithdrawal,
  getWithdrawal,
  listWithdrawals,
  updateWithdrawal,
  type WithdrawalFilters,
  type WithdrawalInput,
} from '@/lib/api/withdrawals'
import { useAuth } from './useAuth'
import { useInvalidateGroupData } from './useGroups'

export function useWithdrawals(
  groupId: string | undefined,
  filters: WithdrawalFilters = {},
  limit?: number,
) {
  return useQuery({
    queryKey: ['withdrawals', groupId, filters, limit],
    queryFn: () => listWithdrawals(groupId!, filters, limit),
    enabled: !!groupId,
  })
}

export function useWithdrawal(groupId: string | undefined, id: string | undefined) {
  return useQuery({
    queryKey: ['withdrawals', groupId, 'one', id],
    queryFn: () => getWithdrawal(id!),
    enabled: !!id,
  })
}

export function useCreateWithdrawal(groupId: string) {
  const { user } = useAuth()
  const invalidate = useInvalidateGroupData()
  return useMutation({
    mutationFn: (input: WithdrawalInput) => createWithdrawal(groupId, user!.id, input),
    onSuccess: () => invalidate(groupId),
  })
}

export function useUpdateWithdrawal(groupId: string, id: string) {
  const invalidate = useInvalidateGroupData()
  return useMutation({
    mutationFn: (input: WithdrawalInput) => updateWithdrawal(id, input),
    onSuccess: () => invalidate(groupId),
  })
}

export function useDeleteWithdrawal(groupId: string) {
  const invalidate = useInvalidateGroupData()
  return useMutation({
    mutationFn: (id: string) => deleteWithdrawal(id),
    onSuccess: () => invalidate(groupId),
  })
}
