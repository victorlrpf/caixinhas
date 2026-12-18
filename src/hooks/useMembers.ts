import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createInvite,
  getActiveInvite,
  joinByCode,
  previewInvite,
  removeMember,
  revokeInvite,
} from '@/lib/api/members'
import { useInvalidateGroupData } from './useGroups'

export function useActiveInvite(groupId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['invite', groupId],
    queryFn: () => getActiveInvite(groupId!),
    enabled: !!groupId && enabled,
  })
}

export function useCreateInvite(groupId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => createInvite(groupId),
    onSuccess: (invite) => qc.setQueryData(['invite', groupId], invite),
  })
}

export function useRevokeInvite(groupId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (inviteId: string) => revokeInvite(inviteId),
    onSuccess: () => qc.setQueryData(['invite', groupId], null),
  })
}

export function useInvitePreview(code: string | undefined) {
  return useQuery({
    queryKey: ['invite-preview', code],
    queryFn: () => previewInvite(code!),
    enabled: !!code,
  })
}

export function useJoinByCode() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => joinByCode(code),
    onSuccess: () => qc.invalidateQueries(),
  })
}

export function useRemoveMember(groupId: string) {
  const invalidate = useInvalidateGroupData()
  return useMutation({
    mutationFn: (userId: string) => removeMember(groupId, userId),
    onSuccess: () => invalidate(groupId),
  })
}
