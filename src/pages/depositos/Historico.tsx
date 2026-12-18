import { useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { DepositRow } from '@/components/DepositRow'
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
import { useMemberTotals } from '@/hooks/useGroups'
import { formatCents, formatMonth } from '@/lib/format'
import type { DepositWithAuthor } from '@/lib/api/deposits'

export default function Historico() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const filters = {
    userId: params.get('pessoa') ?? undefined,
    institution: params.get('banco') ?? undefined,
    month: params.get('mes') ?? undefined,
  }
  const deposits = useDeposits(id, filters)
  const all = useDeposits(id) // para montar a lista de bancos do filtro
  const people = useMemberTotals(id)

  const institutions = useMemo(
    () =>
      Array.from(new Set((all.data ?? []).map((d) => d.institution))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [all.data],
  )

  const groups = useMemo(() => {
    const map = new Map<string, DepositWithAuthor[]>()
    for (const d of deposits.data ?? []) {
      const key = d.deposited_on.slice(0, 7)
      map.set(key, [...(map.get(key) ?? []), d])
    }
    return Array.from(map.entries())
  }, [deposits.data])

  const total = (deposits.data ?? []).reduce((s, d) => s + d.amount_cents, 0)

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const hasFilter = !!(filters.userId || filters.institution || filters.month)

  return (
    <div className="space-y-4">
      <PageHeader title="Histórico" back={`/caixinhas/${id}`} />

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

      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-600">
          {deposits.data?.length ?? 0} {deposits.data?.length === 1 ? 'depósito' : 'depósitos'}
        </span>
        <span>
          Total: <strong>{formatCents(total)}</strong>
        </span>
      </div>
      {hasFilter && (
        <button
          className="text-sm font-semibold text-emerald-700"
          onClick={() => setParams({}, { replace: true })}
        >
          Limpar filtros
        </button>
      )}

      {deposits.isLoading && <Loading />}
      {deposits.error ? (
        <ErrorBox error={deposits.error} onRetry={() => deposits.refetch()} />
      ) : null}
      {deposits.data?.length === 0 && (
        <EmptyState
          icon={SearchX}
          title={hasFilter ? 'Nenhum depósito com esses filtros' : 'Nenhum depósito ainda'}
        />
      )}

      {groups.map(([month, items]) => (
        <Card key={month}>
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-tight">
              {formatMonth(`${month}-01`)}
            </h2>
            <span className="text-sm text-zinc-600">
              {formatCents(items.reduce((s, d) => s + d.amount_cents, 0))}
            </span>
          </div>
          <div className="divide-y divide-zinc-100">
            {items.map((d) => (
              <DepositRow key={d.id} deposit={d} groupId={id!} />
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
