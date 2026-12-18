import { useNavigate, useParams } from 'react-router-dom'
import { WithdrawalForm } from '@/components/WithdrawalForm'
import { Card, ErrorBox, Loading, PageHeader } from '@/components/ui'
import { useGroup } from '@/hooks/useGroups'
import { useMyBalance } from '@/hooks/useMyBalance'
import { useCreateWithdrawal } from '@/hooks/useWithdrawals'

export default function RegistrarRetirada() {
  const { id } = useParams()
  const group = useGroup(id)
  const balance = useMyBalance(id)
  const create = useCreateWithdrawal(id!)
  const navigate = useNavigate()

  if (group.isLoading) return <Loading />
  if (group.error) return <ErrorBox error={group.error} />
  if (group.data?.archived_at) {
    return (
      <div>
        <PageHeader title="Registrar retirada" back={`/caixinhas/${id}`} />
        <ErrorBox error="Esta caixinha está arquivada e não aceita retiradas." />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Registrar retirada"
        subtitle={group.data?.name}
        back={`/caixinhas/${id}`}
      />
      <Card>
        <WithdrawalForm
          key={balance === null ? 'carregando' : 'pronto'}
          availableCents={balance}
          submitLabel="Salvar retirada"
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
