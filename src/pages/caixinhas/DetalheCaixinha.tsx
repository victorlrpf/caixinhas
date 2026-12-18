import { Link, useParams } from 'react-router-dom'
import { ProgressBar } from '@/components/ProgressBar'
import { DepositRow } from '@/components/DepositRow'
import {
  Avatar,
  Card,
  EmptyState,
  ErrorBox,
  LinkButton,
  Loading,
  PageHeader,
} from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useGroup, useMemberTotals } from '@/hooks/useGroups'
import { useDeposits } from '@/hooks/useDeposits'
import { colorOf } from '@/lib/colors'
import { formatCents, formatDay } from '@/lib/format'
import { monthlyPace } from '@/lib/progress'

export default function DetalheCaixinha() {
  const { id } = useParams()
  const { user } = useAuth()
  const group = useGroup(id)
  const totals = useMemberTotals(id)
  const recent = useDeposits(id, {}, 5)

  if (group.isLoading) return <Loading />
  if (group.error) return <ErrorBox error={group.error} onRetry={() => group.refetch()} />

  const g = group.data!
  const c = colorOf(g.color)
  const p = g.progress
  const percent = Number(p?.percent ?? 0)
  const isOwner = g.owner_id === user?.id
  const archived = !!g.archived_at
  const pace = monthlyPace(p?.remaining_cents ?? g.goal_cents, g.target_date, p?.members_count ?? 1)

  return (
    <div className="space-y-4">
      <PageHeader
        title={g.name}
        back="/"
        action={
          isOwner ? (
            <Link
              to={`/caixinhas/${g.id}/configuracoes`}
              className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Configurações"
            >
              ⚙️
            </Link>
          ) : null
        }
      />

      {archived && (
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Esta caixinha está arquivada: dá para ver tudo, mas não aceita depósitos novos.
        </div>
      )}

      <Card className={`${c.soft} border-0`}>
        <div className="flex items-center gap-3">
          <span className="text-4xl" aria-hidden>
            {g.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-600">Guardado</p>
            <p className="text-3xl font-bold">{formatCents(p?.total_cents)}</p>
          </div>
        </div>
        <div className="mt-4">
          <ProgressBar percent={percent} barClass={c.bar} height="h-4" />
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className={`font-semibold ${c.text}`}>
            {percent.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
            {percent >= 100 ? ' · meta batida 🎉' : ''}
          </span>
          <span className="text-slate-600">Meta {formatCents(g.goal_cents)}</span>
        </div>
        {(p?.remaining_cents ?? 0) > 0 && (
          <p className="mt-3 text-sm text-slate-700">
            Faltam <strong>{formatCents(p?.remaining_cents ?? g.goal_cents)}</strong>
            {g.target_date ? ` até ${formatDay(g.target_date)}` : ''}.
          </p>
        )}
        {pace && !pace.overdue && (
          <p className="mt-1 text-sm text-slate-700">
            Para chegar lá: {formatCents(pace.perMonth)} por mês
            {(p?.members_count ?? 1) > 1 ? ` (${formatCents(pace.perPerson)} por pessoa)` : ''}, em{' '}
            {pace.months} {pace.months === 1 ? 'mês' : 'meses'}.
          </p>
        )}
        {pace && pace.overdue && (
          <p className="mt-1 text-sm text-rose-700">
            A data-alvo já passou e a meta ainda não foi batida.
          </p>
        )}
        {g.description && <p className="mt-3 text-sm text-slate-600">{g.description}</p>}
      </Card>

      {!archived && (
        <LinkButton to={`/caixinhas/${g.id}/depositar`} full>
          + Registrar depósito
        </LinkButton>
      )}

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Quanto cada um guardou</h2>
          <Link
            to={`/caixinhas/${g.id}/membros`}
            className="text-sm font-semibold text-emerald-700"
          >
            Membros
          </Link>
        </div>
        {totals.isLoading && <Loading />}
        {totals.error ? <ErrorBox error={totals.error} /> : null}
        <ul className="space-y-3">
          {totals.data?.map((m) => (
            <li key={m.user_id} className="space-y-1">
              <div className="flex items-center gap-2 text-sm">
                <Avatar name={m.full_name} url={m.avatar_url} size={28} />
                <span className="flex-1 truncate">
                  {m.full_name ?? 'Ex-participante'}
                  {m.user_id === user?.id ? ' (você)' : ''}
                  {!m.is_member && <span className="text-slate-400"> · ex-participante</span>}
                </span>
                <span className="font-semibold">{formatCents(m.total_cents)}</span>
              </div>
              <ProgressBar percent={Number(m.share_percent ?? 0)} barClass={c.bar} height="h-1.5" />
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <div className="mb-1 flex items-center justify-between">
          <h2 className="font-semibold">Últimos depósitos</h2>
          <Link
            to={`/caixinhas/${g.id}/depositos`}
            className="text-sm font-semibold text-emerald-700"
          >
            Ver histórico
          </Link>
        </div>
        {recent.isLoading && <Loading />}
        {recent.error ? <ErrorBox error={recent.error} /> : null}
        {recent.data?.length === 0 && (
          <EmptyState
            emoji="💸"
            title="Nenhum depósito ainda"
            text="Registre o primeiro para começar."
          />
        )}
        <div className="divide-y divide-slate-100">
          {recent.data?.map((d) => (
            <DepositRow key={d.id} deposit={d} groupId={g.id} />
          ))}
        </div>
      </Card>
    </div>
  )
}
