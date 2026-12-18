import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { DepositForm } from '@/components/DepositForm'
import { Avatar, Button, Card, ErrorBox, Loading, PageHeader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useDeposit } from '@/hooks/useDeposits'
import { useGroup } from '@/hooks/useGroups'
import { useDeleteDeposit, useUpdateDeposit } from '@/hooks/useDepositMutations'
import { formatCents, formatDay } from '@/lib/format'

export default function DetalheDeposito() {
  const { id, depositoId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const group = useGroup(id)
  const deposit = useDeposit(id, depositoId)
  const update = useUpdateDeposit(id!, depositoId!)
  const remove = useDeleteDeposit(id!)
  const [editing, setEditing] = useState(false)

  if (deposit.isLoading || group.isLoading) return <Loading />
  if (deposit.error) return <ErrorBox error={deposit.error} />
  if (group.error) return <ErrorBox error={group.error} />

  const d = deposit.data!
  const isAuthor = d.user_id === user?.id
  const isOwner = group.data?.owner_id === user?.id
  const archived = !!group.data?.archived_at
  const back = `/caixinhas/${id}/depositos`

  if (editing) {
    return (
      <div>
        <PageHeader title="Editar depósito" />
        <Card>
          <DepositForm
            initial={d}
            submitLabel="Salvar alterações"
            error={update.error}
            onSubmit={async (input) => {
              const ok = await update.mutateAsync(input).catch(() => null)
              if (ok) setEditing(false)
            }}
          />
          <Button variant="ghost" full className="mt-2" onClick={() => setEditing(false)}>
            Cancelar
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Depósito" back={back} />
      <Card className="space-y-4">
        <p className="text-3xl font-bold text-emerald-700">{formatCents(d.amount_cents)}</p>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-slate-500">Onde guardou</dt>
            <dd className="font-medium">{d.institution}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Dia</dt>
            <dd className="font-medium">{formatDay(d.deposited_on)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-slate-500">Quem guardou</dt>
            <dd className="mt-1 flex items-center gap-2 font-medium">
              <Avatar name={d.author?.full_name} url={d.author?.avatar_url} size={28} />
              {d.author?.full_name ?? 'Ex-participante'}
              {isAuthor ? ' (você)' : ''}
            </dd>
          </div>
          {d.note && (
            <div className="col-span-2">
              <dt className="text-slate-500">Observação</dt>
              <dd className="font-medium whitespace-pre-wrap">{d.note}</dd>
            </div>
          )}
        </dl>
      </Card>

      {remove.error ? <ErrorBox error={remove.error} /> : null}
      {update.error ? <ErrorBox error={update.error} /> : null}

      <div className="flex flex-col gap-2">
        {isAuthor && !archived && (
          <Button variant="secondary" full onClick={() => setEditing(true)}>
            Editar
          </Button>
        )}
        {(isAuthor || isOwner) && (
          <Button
            variant="danger"
            full
            loading={remove.isPending}
            onClick={async () => {
              const who = isAuthor
                ? 'seu depósito'
                : `o depósito de ${d.author?.full_name ?? 'ex-participante'}`
              if (
                !window.confirm(
                  `Apagar ${who} de ${formatCents(d.amount_cents)}? Isso não tem volta.`,
                )
              )
                return
              const ok = await remove
                .mutateAsync(d.id)
                .then(() => true)
                .catch(() => false)
              if (ok) navigate(back, { replace: true })
            }}
          >
            Apagar depósito
          </Button>
        )}
      </div>
    </div>
  )
}
