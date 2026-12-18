import { useMutation } from '@tanstack/react-query'
import { createDeposit, deleteDeposit, updateDeposit, type DepositInput } from '@/lib/api/deposits'
import { useAuth } from './useAuth'
import { useInvalidateGroupData } from './useGroups'

export function useCreateDeposit(groupId: string) {
  const { user } = useAuth()
  const invalidate = useInvalidateGroupData()
  return useMutation({
    mutationFn: (input: DepositInput) => createDeposit(groupId, user!.id, input),
    onSuccess: () => invalidate(groupId),
  })
}

export function useUpdateDeposit(groupId: string, id: string) {
  const invalidate = useInvalidateGroupData()
  return useMutation({
    mutationFn: (input: DepositInput) => updateDeposit(id, input),
    onSuccess: () => invalidate(groupId),
  })
}

export function useDeleteDeposit(groupId: string) {
  const invalidate = useInvalidateGroupData()
  return useMutation({
    mutationFn: (id: string) => deleteDeposit(id),
    onSuccess: () => invalidate(groupId),
  })
}
