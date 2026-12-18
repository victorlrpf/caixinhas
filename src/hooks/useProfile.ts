import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getProfile, updateProfile, uploadAvatar } from '@/lib/api/profiles'
import { useAuth } from './useAuth'

export function useProfile() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['profile', user?.id],
    queryFn: () => getProfile(user!.id),
    enabled: !!user,
  })
}

export function useUpdateProfile() {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (values: { full_name?: string; avatarFile?: File | null }) => {
      const patch: { full_name?: string; avatar_url?: string | null } = {}
      if (values.full_name !== undefined) patch.full_name = values.full_name
      if (values.avatarFile) patch.avatar_url = await uploadAvatar(user!.id, values.avatarFile)
      return updateProfile(user!.id, patch)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] })
      qc.invalidateQueries({ queryKey: ['members'] })
    },
  })
}
