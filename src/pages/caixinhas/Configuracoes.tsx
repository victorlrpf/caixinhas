import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { GroupForm } from '@/components/GroupForm'
import { Archive, ArchiveRestore, Trash2 } from 'lucide-react'
import { Button, Card, ErrorBox, Loading, PageHeader, SectionTitle } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useDeleteGroup, useGroup, useUpdateGroup } from '@/hooks/useGroups'

export default function Configuracoes() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const group = useGroup(id)
  const update = useUpdateGroup(id!)
  const remove = useDeleteGroup()

  if (group.isLoading) return <Loading />
  if (group.error) return <ErrorBox error={group.error} />
  const g = group.data!
  if (g.owner_id !== user?.id) return <Navigate to={`/caixinhas/${id}`} replace />
  const archived = !!g.archived_at

  return (
    <div className="space-y-4">
      <PageHeader title="Configurações" back={`/caixinhas/${id}`} />

      <Card>
        <GroupForm
          key={g.updated_at}
          initial={g}
          submitLabel="Salvar alterações"
          error={update.error}
          onSubmit={async (input) => {
            const ok = await update.mutateAsync(input).catch(() => null)
            if (ok) navigate(`/caixinhas/${id}`)
          }}
        />
      </Card>

      <Card className="space-y-3">
        <SectionTitle title={archived ? 'Caixinha arquivada' : 'Arquivar caixinha'} />
        <p className="text-sm text-zinc-600">
          {archived
            ? 'Reative para voltar a aceitar depósitos e convites.'
            : 'A caixinha fica só para consulta: ninguém registra depósitos novos. Dá para reativar depois.'}
        </p>
        <Button
          variant="secondary"
          full
          icon={archived ? ArchiveRestore : Archive}
          loading={update.isPending}
          onClick={() => update.mutate({ archived_at: archived ? null : new Date().toISOString() })}
        >
          {archived ? 'Reativar caixinha' : 'Arquivar caixinha'}
        </Button>
      </Card>

      <Card className="space-y-3 border-rose-200/80">
        <SectionTitle title="Excluir caixinha" />
        <p className="text-sm text-zinc-600">
          Apaga a caixinha, os membros, os convites e todos os depósitos registrados. Não tem como
          desfazer.
        </p>
        {remove.error ? <ErrorBox error={remove.error} /> : null}
        <Button
          variant="danger"
          full
          icon={Trash2}
          loading={remove.isPending}
          onClick={async () => {
            const typed = window.prompt(`Para excluir, digite o nome da caixinha: ${g.name}`)
            if (typed === null) return
            if (typed.trim() !== g.name.trim()) {
              window.alert('O nome não confere. Nada foi excluído.')
              return
            }
            const ok = await remove
              .mutateAsync(g.id)
              .then(() => true)
              .catch(() => false)
            if (ok) navigate('/', { replace: true })
          }}
        >
          Excluir caixinha
        </Button>
      </Card>
    </div>
  )
}
