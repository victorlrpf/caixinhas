import { useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { MovementRow } from '@/components/MovementRow'
import {
  Card,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
} from '@/components/ui'
import { useDeposits } from '@/hooks/useDeposits'
import { useWithdrawals } from '@/hooks/useWithdrawals'
import { useMovements } from '@/hooks/useMovements'
import { useMemberTotals } from '@/hooks/useGroups'
import { formatCents, formatMonth } from '@/lib/format'
import { signedCents, type Movement, type MovementKind } from '@/lib/movements'

export default function Historico() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const filters = {
    userId: params.get('pessoa') ?? undefined,
    institution: params.get('banco') ?? undefined,
    month: params.get('mes') ?? undefined,
    kind: (params.get('tipo') ?? undefined) as MovementKind | undefined,
  }
  const movements = useMovements(id, filters)
  // para montar a lista de bancos do filtro
  const allDeposits = useDeposits(id)
  const allWithdrawals = useWithdrawals(id)
  const people = useMemberTotals(id)

  const institutions = useMemo(
    () =>
      Array.from(
        new Set(
          [...(allDeposits.data ?? []), ...(allWithdrawals.data ?? [])].map((d) => d.institution),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [allDeposits.data, allWithdrawals.data],
  )

  const groups = useMemo(() => {
    const map = new Map<string, Movement[]>()
    for (const d of movements.data ?? []) {
      const key = d.day.slice(0, 7)
      map.set(key, [...(map.get(key) ?? []), d])
    }
    return Array.from(map.entries())
  }, [movements.data])

  const list = movements.data ?? []
  const deposited = list.filter((m) => m.kind === 'deposit').reduce((s, m) => s + m.amount_cents, 0)
  const withdrawn = list
    .filter((m) => m.kind === 'withdrawal')
    .reduce((s, m) => s + m.amount_cents, 0)

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const hasFilter = !!(filters.userId || filters.institution || filters.month || filters.kind)

  return (
    <div className="space-y-4">
      <PageHeader title="Histórico" back={`/caixinhas/${id}`} />

      <div className="flex gap-1 rounded-xl bg-zinc-100 p-1">
        {(
          [
            ['', 'Tudo'],
            ['deposit', 'Depósitos'],
            ['withdrawal', 'Retiradas'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={label}
            onClick={() => setFilter('tipo', value)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              (filters.kind ?? '') === value
                ? 'bg-white text-zinc-900 shadow-card'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card className="grid gap-3 p-4 sm:grid-cols-3">
        <Field label="Pessoa" htmlFor="f-pessoa">
          <Select
            id="f-pessoa"
            value={filters.userId ?? ''}
            onChange={(e) => setFilter('pessoa', e.target.value)}
          >
            <option value="">Todas</option>
            {people.data?.map((p) => (
              <option key={p.user_id} value={p.user_id ?? ''}>
                {p.full_name ?? 'Ex-participante'}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Banco" htmlFor="f-banco">
          <Select
            id="f-banco"
            value={filters.institution ?? ''}
            onChange={(e) => setFilter('banco', e.target.value)}
          >
            <option value="">Todos</option>
            {institutions.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Mês" htmlFor="f-mes">
          <Input
            id="f-mes"
            type="month"
            value={filters.month ?? ''}
            onChange={(e) => setFilter('mes', e.target.value)}
          />
        </Field>
      </Card>

      <div className="grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-xl border border-zinc-200/80 bg-white px-3 py-2.5 shadow-card">
          <p className="text-xs text-zinc-500">Entrou</p>
          <p className="num font-semibold text-emerald-600">+{formatCents(deposited)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white px-3 py-2.5 shadow-card">
          <p className="text-xs text-zinc-500">Saiu</p>
          <p className="num font-semibold text-rose-600">−{formatCents(withdrawn)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white px-3 py-2.5 shadow-card">
          <p className="text-xs text-zinc-500">Saldo</p>
          <p className="num font-semibold">{formatCents(deposited - withdrawn)}</p>
        </div>
      </div>
      <p className="text-sm text-zinc-600">
        {list.length} {list.length === 1 ? 'movimentação' : 'movimentações'}
      </p>
      {hasFilter && (
        <button
          className="text-sm font-semibold text-emerald-700"
          onClick={() => setParams({}, { replace: true })}
        >
          Limpar filtros
        </button>
      )}

      {movements.isLoading && <Loading />}
      {movements.error ? (
        <ErrorBox error={movements.error} onRetry={() => movements.refetch()} />
      ) : null}
      {movements.data?.length === 0 && (
        <EmptyState
          icon={SearchX}
          title={
            hasFilter ? 'Nenhuma movimentação com esses filtros' : 'Nenhuma movimentação ainda'
          }
        />
      )}

      {groups.map(([month, items]) => (
        <Card key={month}>
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-tight">
              {formatMonth(`${month}-01`)}
            </h2>
            <span className="text-sm text-zinc-600">
              {formatCents(items.reduce((s, d) => s + signedCents(d), 0))}
            </span>
          </div>
          <div className="divide-y divide-zinc-100">
            {items.map((m) => (
              <MovementRow key={`${m.kind}-${m.id}`} movement={m} groupId={id!} />
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
