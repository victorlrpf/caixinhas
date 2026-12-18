import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createGroup,
  deleteGroup,
  getGroup,
  listMemberTotals,
  listMonthlyTotals,
  listMyGroups,
  updateGroup,
  type GroupInput,
} from '@/lib/api/groups'
import { useAuth } from './useAuth'

export function useMyGroups() {
  return useQuery({ queryKey: ['groups'], queryFn: listMyGroups })
}

export function useGroup(id: string | undefined) {
  return useQuery({ queryKey: ['group', id], queryFn: () => getGroup(id!), enabled: !!id })
}

export function useMemberTotals(groupId: string | undefined) {
  return useQuery({
    queryKey: ['members', 'totals', groupId],
    queryFn: () => listMemberTotals(groupId!),
    enabled: !!groupId,
  })
}

/** Totais por mês, para o gráfico de evolução */
export function useMonthlyTotals(groupId: string | undefined) {
  return useQuery({
    queryKey: ['monthly', groupId],
    queryFn: () => listMonthlyTotals(groupId!),
    enabled: !!groupId,
  })
}

export function useCreateGroup() {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: GroupInput) => createGroup(user!.id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['groups'] }),
  })
}

export function useUpdateGroup(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<GroupInput> & { archived_at?: string | null }) =>
      updateGroup(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['groups'] })
      qc.invalidateQueries({ queryKey: ['group', id] })
      qc.invalidateQueries({ queryKey: ['reminders'] })
    },
  })
}

export function useDeleteGroup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteGroup,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['groups'] }),
  })
}

/** Invalida tudo que depende dos depósitos e retiradas de uma caixinha */
export function useInvalidateGroupData() {
  const qc = useQueryClient()
  return (groupId: string) => {
    qc.invalidateQueries({ queryKey: ['groups'] })
    qc.invalidateQueries({ queryKey: ['group', groupId] })
    qc.invalidateQueries({ queryKey: ['members'] })
    qc.invalidateQueries({ queryKey: ['deposits', groupId] })
    qc.invalidateQueries({ queryKey: ['withdrawals', groupId] })
    qc.invalidateQueries({ queryKey: ['monthly', groupId] })
    qc.invalidateQueries({ queryKey: ['reminders'] })
  }
}
