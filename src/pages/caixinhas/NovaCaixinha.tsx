import { useNavigate } from 'react-router-dom'
import { GroupForm } from '@/components/GroupForm'
import { Card, PageHeader } from '@/components/ui'
import { useCreateGroup } from '@/hooks/useGroups'

export default function NovaCaixinha() {
  const create = useCreateGroup()
  const navigate = useNavigate()
  return (
    <div>
      <PageHeader title="Nova caixinha" back="/" />
      <Card>
        <GroupForm
          submitLabel="Criar caixinha"
          error={create.error}
          onSubmit={async (input) => {
            const group = await create.mutateAsync(input).catch(() => null)
            if (group) navigate(`/caixinhas/${group.id}/membros?nova=1`, { replace: true })
          }}
        />
      </Card>
    </div>
  )
}
