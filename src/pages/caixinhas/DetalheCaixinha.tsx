import { Link, useParams } from 'react-router-dom'
import {
  Archive,
  CalendarDays,
  ArrowUpRight,
  History,
  Plus,
  ReceiptText,
  Settings,
  Target,
  Users,
} from 'lucide-react'
import { ProgressBar, ProgressRing } from '@/components/ProgressBar'
import { MovementRow } from '@/components/MovementRow'
import { EvolutionCard } from '@/components/EvolutionCard'
import { GroupReminder } from '@/components/Reminders'
import {
  Avatar,
  Card,
  EmptyState,
  ErrorBox,
  LinkButton,
  Loading,
  Notice,
  PageHeader,
  SectionTitle,
  Skeleton,
  TextLink,
} from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useGroup, useMemberTotals } from '@/hooks/useGroups'
import { useMovements } from '@/hooks/useMovements'
import { colorOf, iconOf } from '@/lib/colors'
import { formatCents, formatDay } from '@/lib/format'
import { monthlyPace } from '@/lib/progress'

export default function DetalheCaixinha() {
  const { id } = useParams()
  const { user } = useAuth()
  const group = useGroup(id)
  const totals = useMemberTotals(id)
  const recent = useMovements(id, {}, 5)

  if (group.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-56" />
        <Skeleton className="h-40" />
      </div>
    )
  }
  if (group.error) return <ErrorBox error={group.error} onRetry={() => group.refetch()} />

  const g = group.data!
  const c = colorOf(g.color)
  const Icon = iconOf(g.icon)
  const p = g.progress
  const percent = Number(p?.percent ?? 0)
  const remaining = p?.remaining_cents ?? g.goal_cents
  const members = p?.members_count ?? 1
  const isOwner = g.owner_id === user?.id
  const archived = !!g.archived_at
  const pace = monthlyPace(remaining, g.target_date, members)

  return (
    <div className="space-y-4">
      <PageHeader
        title={g.name}
        subtitle={`${members} ${members === 1 ? 'pessoa' : 'pessoas'}${isOwner ? ' · você é o dono' : ''}`}
        back="/"
        action={
          isOwner ? (
            <Link
              to={`/caixinhas/${g.id}/configuracoes`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-card hover:bg-zinc-50"
              aria-label="Configurações"
            >
              <Settings className="h-[18px] w-[18px]" />
            </Link>
          ) : null
        }
      />

      {archived && (
        <Notice tone="warning" icon={Archive}>
          Esta caixinha está arquivada: dá para ver tudo, mas não aceita depósitos nem retiradas
          novos.
        </Notice>
      )}

      <div
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white shadow-float ${c.gradient}`}
      >
        <Icon
          aria-hidden
          className="pointer-events-none absolute -right-6 -bottom-6 h-40 w-40 text-white/10"
          strokeWidth={1.5}
        />
        <div className="relative flex items-center gap-5">
          <ProgressRing percent={percent} />
          <div className="min-w-0">
            <p className="text-sm text-white/75">Guardado</p>
            <p className="num text-3xl font-semibold tracking-tight">
              {formatCents(p?.total_cents)}
            </p>
            <p className="num mt-0.5 text-sm text-white/75">meta de {formatCents(g.goal_cents)}</p>
            {(p?.withdrawn_cents ?? 0) > 0 && (
              <p className="num mt-0.5 text-xs text-white/70">
                {formatCents(p?.deposited_cents)} guardado · {formatCents(p?.withdrawn_cents)}{' '}
                retirado
              </p>
            )}
            {percent >= 100 && (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium">
                <Target className="h-3.5 w-3.5" /> Meta batida
              </span>
            )}
          </div>
        </div>

        {(remaining > 0 || g.target_date) && (
          <div className="relative mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <p className="text-xs text-white/75">Falta</p>
              <p className="num font-semibold">{formatCents(remaining)}</p>
            </div>
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <p className="flex items-center gap-1 text-xs text-white/75">
                <CalendarDays className="h-3.5 w-3.5" /> Data-alvo
              </p>
              <p className="font-semibold">
                {g.target_date ? formatDay(g.target_date, "d 'de' MMM yyyy") : 'Sem data'}
              </p>
            </div>
          </div>
        )}
        {pace && !pace.overdue && (
          <p className="relative mt-4 text-sm text-white/90">
            Guardando <strong className="num">{formatCents(pace.perMonth)}</strong> por mês
            {members > 1 ? (
              <>
                {' '}
                (<span className="num">{formatCents(pace.perPerson)}</span> por pessoa)
              </>
            ) : null}
            , vocês chegam lá em {pace.months} {pace.months === 1 ? 'mês' : 'meses'}.
          </p>
        )}
        {pace && pace.overdue && (
          <p className="relative mt-4 text-sm text-white/90">
            A data-alvo já passou e a meta ainda não foi batida.
          </p>
        )}
      </div>

      {g.description && <p className="px-1 text-sm text-zinc-600">{g.description}</p>}

      <GroupReminder groupId={g.id} reminderDay={g.reminder_day} archived={archived} />

      {!archived && (
        <div className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-2">
          <LinkButton to={`/caixinhas/${g.id}/depositar`} icon={Plus} size="lg" full>
            Registrar depósito
          </LinkButton>
          <LinkButton
            to={`/caixinhas/${g.id}/retirar`}
            icon={ArrowUpRight}
            variant="secondary"
            size="lg"
            full
          >
            <span className="hidden sm:inline">Registrar retirada</span>
            <span className="sm:hidden">Retirar</span>
          </LinkButton>
        </div>
      )}

      <EvolutionCard groupId={g.id} goalCents={g.goal_cents} targetDate={g.target_date} color={c} />

      <Card>
        <SectionTitle
          title="Saldo de cada um"
          action={
            <Link
              to={`/caixinhas/${g.id}/membros`}
              className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              <Users className="h-4 w-4" /> Membros
            </Link>
          }
        />
        {totals.isLoading && <Loading />}
        {totals.error ? <ErrorBox error={totals.error} /> : null}
        <ul className="space-y-4">
          {totals.data?.map((m) => (
            <li key={m.user_id}>
              <div className="flex items-center gap-3">
                <Avatar name={m.full_name} url={m.avatar_url} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium">
                      {m.full_name ?? 'Ex-participante'}
                      {m.user_id === user?.id && (
                        <span className="font-normal text-zinc-400"> (você)</span>
                      )}
                      {!m.is_member && <span className="font-normal text-zinc-400"> · saiu</span>}
                    </span>
                    <span className="num text-sm font-semibold">{formatCents(m.total_cents)}</span>
                  </div>
                  {(m.withdrawn_cents ?? 0) > 0 && (
                    <p className="num text-xs text-zinc-500">
                      guardou {formatCents(m.deposited_cents)} · tirou{' '}
                      <span className="text-rose-600">{formatCents(m.withdrawn_cents)}</span>
                    </p>
                  )}
                  <div className="mt-1.5 flex items-center gap-2">
                    <ProgressBar
                      percent={Number(m.share_percent ?? 0)}
                      barClass={c.bar}
                      height="h-1.5"
                    />
                    <span className="num w-10 text-right text-xs text-zinc-400">
                      {Math.round(Number(m.share_percent ?? 0))}%
                    </span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionTitle
          title="Últimas movimentações"
          action={
            <span className="flex items-center gap-1.5">
              <History className="h-4 w-4 text-emerald-700" />
              <TextLink to={`/caixinhas/${g.id}/depositos`}>Histórico</TextLink>
            </span>
          }
        />
        {recent.isLoading && <Loading />}
        {recent.error ? <ErrorBox error={recent.error} /> : null}
        {recent.data?.length === 0 && (
          <EmptyState
            icon={ReceiptText}
            title="Nenhuma movimentação ainda"
            text="Registre o primeiro para começar."
          />
        )}
        <div className="divide-y divide-zinc-100">
          {recent.data?.map((m) => (
            <MovementRow key={`${m.kind}-${m.id}`} movement={m} groupId={g.id} />
          ))}
        </div>
      </Card>
    </div>
  )
}
