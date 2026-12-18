import { useNavigate, useParams } from 'react-router-dom'
import { DepositForm } from '@/components/DepositForm'
import { Card, ErrorBox, Loading, PageHeader } from '@/components/ui'
import { useGroup } from '@/hooks/useGroups'
import { useCreateDeposit } from '@/hooks/useDepositMutations'

export default function RegistrarDeposito() {
  const { id } = useParams()
  const group = useGroup(id)
  const create = useCreateDeposit(id!)
  const navigate = useNavigate()

  if (group.isLoading) return <Loading />
  if (group.error) return <ErrorBox error={group.error} />
  if (group.data?.archived_at) {
    return (
      <div>
        <PageHeader title="Registrar depósito" back={`/caixinhas/${id}`} />
        <ErrorBox error="Esta caixinha está arquivada e não aceita depósitos." />
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Registrar depósito" back={`/caixinhas/${id}`} />
      <p className="mb-3 text-sm text-slate-600">
        {group.data?.emoji} {group.data?.name}
      </p>
      <Card>
        <DepositForm
          submitLabel="Salvar depósito"
          error={create.error}
          onSubmit={async (input) => {
            const ok = await create.mutateAsync(input).catch(() => null)
            if (ok) navigate(`/caixinhas/${id}`, { replace: true })
          }}
        />
      </Card>
    </div>
  )
}
