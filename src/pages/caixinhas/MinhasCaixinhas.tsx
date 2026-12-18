import { useState } from 'react'
import { Archive, KeyRound, PiggyBank, Plus, TrendingUp } from 'lucide-react'
import { GroupCard } from '@/components/GroupCard'
import { PendingReminders } from '@/components/Reminders'
import { EmptyState, ErrorBox, LinkButton, Skeleton } from '@/components/ui'
import { useMyGroups } from '@/hooks/useGroups'
import { useProfile } from '@/hooks/useProfile'
import { sumActiveGroups } from '@/lib/balance'
import { formatCents } from '@/lib/format'

export default function MinhasCaixinhas() {
  const groups = useMyGroups()
  const profile = useProfile()
  const [showArchived, setShowArchived] = useState(false)
  const firstName = profile.data?.full_name?.split(' ')[0]

  const header = (
    <div className="mb-6">
      <p className="text-sm text-zinc-500">{firstName ? `Olá, ${firstName}` : 'Olá'}</p>
      <h1 className="text-2xl font-semibold tracking-tight">Minhas caixinhas</h1>
    </div>
  )

  if (groups.isLoading) {
    return (
      <div>
        {header}
        <Skeleton className="mb-4 h-28" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    )
  }
  if (groups.error) return <ErrorBox error={groups.error} onRetry={() => groups.refetch()} />

  const all = groups.data!
  const active = all.filter((g) => !g.archived_at)
  const archived = all.filter((g) => g.archived_at)
  const { saved, goal } = sumActiveGroups(all)

  if (all.length === 0) {
    return (
      <div>
        {header}
        <EmptyState
          icon={PiggyBank}
          title="Nenhuma caixinha ainda"
          text="Crie uma caixinha com uma meta e convide o grupo, ou entre numa caixinha com o código que te mandaram."
          action={
            <div className="flex flex-col gap-2">
              <LinkButton to="/caixinhas/nova" icon={Plus} full>
                Criar caixinha
              </LinkButton>
              <LinkButton to="/entrar-com-codigo" variant="secondary" icon={KeyRound} full>
                Entrar com código
              </LinkButton>
            </div>
          }
        />
      </div>
    )
  }

  return (
    <div>
      {header}

      <PendingReminders />

      {active.length > 0 && (
        <div className="mb-5 rounded-2xl bg-zinc-900 p-5 text-white shadow-float">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <TrendingUp className="h-4 w-4" />
            Guardado nas caixinhas ativas
          </div>
          <p className="num mt-2 text-3xl font-semibold tracking-tight">{formatCents(saved)}</p>
          <p className="num mt-1 text-sm text-zinc-400">
            de {formatCents(goal)} em {active.length}{' '}
            {active.length === 1 ? 'caixinha' : 'caixinhas'}
          </p>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-2">
        <LinkButton to="/caixinhas/nova" icon={Plus} full>
          Nova caixinha
        </LinkButton>
        <LinkButton to="/entrar-com-codigo" variant="secondary" icon={KeyRound} full>
          Usar código
        </LinkButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {active.map((g) => (
          <GroupCard key={g.id} group={g} />
        ))}
      </div>
      {active.length === 0 && (
        <p className="text-sm text-zinc-500">Todas as suas caixinhas estão arquivadas.</p>
      )}

      {archived.length > 0 && (
        <div className="mt-8">
          <button
            className="flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-900"
            onClick={() => setShowArchived((v) => !v)}
          >
            <Archive className="h-4 w-4" />
            {showArchived ? 'Esconder' : 'Mostrar'} arquivadas ({archived.length})
          </button>
          {showArchived && (
            <div className="mt-3 grid gap-3 opacity-70 sm:grid-cols-2">
              {archived.map((g) => (
                <GroupCard key={g.id} group={g} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
