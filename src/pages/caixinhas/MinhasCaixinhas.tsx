import { useState } from 'react'
import { GroupCard } from '@/components/GroupCard'
import { EmptyState, ErrorBox, LinkButton, Loading } from '@/components/ui'
import { useMyGroups } from '@/hooks/useGroups'
import { useProfile } from '@/hooks/useProfile'

export default function MinhasCaixinhas() {
  const groups = useMyGroups()
  const profile = useProfile()
  const [showArchived, setShowArchived] = useState(false)

  if (groups.isLoading) return <Loading />
  if (groups.error) return <ErrorBox error={groups.error} onRetry={() => groups.refetch()} />

  const active = groups.data!.filter((g) => !g.archived_at)
  const archived = groups.data!.filter((g) => g.archived_at)
  const firstName = profile.data?.full_name?.split(' ')[0]

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-slate-500">{firstName ? `Olá, ${firstName}` : 'Olá'}</p>
        <h1 className="text-xl font-bold">Minhas caixinhas</h1>
      </div>

      {groups.data!.length === 0 ? (
        <EmptyState
          emoji="🐷"
          title="Nenhuma caixinha ainda"
          text="Crie uma caixinha com uma meta e convide o grupo, ou entre numa caixinha com o código que te mandaram."
          action={
            <div className="flex flex-col gap-2">
              <LinkButton to="/caixinhas/nova" full>
                Criar caixinha
              </LinkButton>
              <LinkButton to="/entrar-com-codigo" variant="secondary" full>
                Entrar com código
              </LinkButton>
            </div>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {active.map((g) => (
              <GroupCard key={g.id} group={g} />
            ))}
          </div>
          {active.length === 0 && (
            <p className="text-sm text-slate-500">Todas as suas caixinhas estão arquivadas.</p>
          )}
          <div className="flex gap-2">
            <LinkButton to="/caixinhas/nova" full>
              + Nova caixinha
            </LinkButton>
            <LinkButton to="/entrar-com-codigo" variant="secondary" full>
              Entrar com código
            </LinkButton>
          </div>
          {archived.length > 0 && (
            <div>
              <button
                className="text-sm font-semibold text-slate-600"
                onClick={() => setShowArchived((v) => !v)}
              >
                {showArchived ? 'Esconder' : 'Mostrar'} arquivadas ({archived.length})
              </button>
              {showArchived && (
                <div className="mt-3 grid gap-3 opacity-80 sm:grid-cols-2">
                  {archived.map((g) => (
                    <GroupCard key={g.id} group={g} />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
