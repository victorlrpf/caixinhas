import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, Landmark, MessageSquareText, Pencil, Trash2 } from 'lucide-react'
import { WithdrawalForm } from '@/components/WithdrawalForm'
import { Avatar, Button, Card, ErrorBox, Loading, PageHeader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useGroup } from '@/hooks/useGroups'
import { useMyBalance } from '@/hooks/useMyBalance'
import { useDeleteWithdrawal, useUpdateWithdrawal, useWithdrawal } from '@/hooks/useWithdrawals'
import { formatCents, formatDay } from '@/lib/format'
import { limitWhenEditingWithdrawal } from '@/lib/balance'

export default function DetalheRetirada() {
  const { id, retiradaId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const group = useGroup(id)
  const withdrawal = useWithdrawal(id, retiradaId)
  const balance = useMyBalance(id)
  const update = useUpdateWithdrawal(id!, retiradaId!)
  const remove = useDeleteWithdrawal(id!)
  const [editing, setEditing] = useState(false)

  if (withdrawal.isLoading || group.isLoading) return <Loading />
  if (withdrawal.error) return <ErrorBox error={withdrawal.error} />
  if (group.error) return <ErrorBox error={group.error} />

  const w = withdrawal.data!
  const isAuthor = w.user_id === user?.id
  const isOwner = group.data?.owner_id === user?.id
  const archived = !!group.data?.archived_at
  const back = `/caixinhas/${id}/depositos`

  if (editing) {
    return (
      <div>
        <PageHeader title="Editar retirada" />
        <Card>
          <WithdrawalForm
            initial={w}
            // ao editar, o valor atual desta retirada volta a ficar disponível
            availableCents={limitWhenEditingWithdrawal(balance, w.amount_cents)}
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
      <PageHeader title="Retirada" back={back} />
      <Card className="space-y-4">
        <div>
          <p className="text-sm text-zinc-500">Valor retirado</p>
          <p className="num text-4xl font-semibold tracking-tight text-rose-600">
            −{formatCents(w.amount_cents)}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-4 border-t border-zinc-100 pt-4 text-sm">
          <div>
            <dt className="flex items-center gap-1.5 text-zinc-500">
              <Landmark className="h-3.5 w-3.5" /> De onde saiu
            </dt>
            <dd className="font-medium">{w.institution}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-zinc-500">
              <CalendarDays className="h-3.5 w-3.5" /> Dia
            </dt>
            <dd className="font-medium">{formatDay(w.withdrawn_on)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-zinc-500">Quem tirou</dt>
            <dd className="mt-1 flex items-center gap-2 font-medium">
              <Avatar name={w.author?.full_name} url={w.author?.avatar_url} size={28} />
              {w.author?.full_name ?? 'Ex-participante'}
              {isAuthor ? ' (você)' : ''}
            </dd>
          </div>
          {w.reason && (
            <div className="col-span-2">
              <dt className="flex items-center gap-1.5 text-zinc-500">
                <MessageSquareText className="h-3.5 w-3.5" /> Motivo
              </dt>
              <dd className="font-medium whitespace-pre-wrap">{w.reason}</dd>
            </div>
          )}
        </dl>
      </Card>

      {remove.error ? <ErrorBox error={remove.error} /> : null}
      {update.error ? <ErrorBox error={update.error} /> : null}

      <div className="flex flex-col gap-2">
        {isAuthor && !archived && (
          <Button variant="secondary" full icon={Pencil} onClick={() => setEditing(true)}>
            Editar
          </Button>
        )}
        {(isAuthor || isOwner) && (
          <Button
            variant="danger"
            full
            icon={Trash2}
            loading={remove.isPending}
            onClick={async () => {
              const who = isAuthor
                ? 'sua retirada'
                : `a retirada de ${w.author?.full_name ?? 'ex-participante'}`
              if (
                !window.confirm(
                  `Apagar ${who} de ${formatCents(w.amount_cents)}? O valor volta para o saldo. Isso não tem volta.`,
                )
              )
                return
              const ok = await remove
                .mutateAsync(w.id)
                .then(() => true)
                .catch(() => false)
              if (ok) navigate(back, { replace: true })
            }}
          >
            Apagar retirada
          </Button>
        )}
      </div>
    </div>
  )
}
