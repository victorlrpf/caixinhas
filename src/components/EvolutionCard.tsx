import { useMemo } from 'react'
import { ChartLine } from 'lucide-react'
import { EvolutionChart } from './EvolutionChart'
import { Card, EmptyState, ErrorBox, SectionTitle, Skeleton } from './ui'
import { useMonthlyTotals } from '@/hooks/useGroups'
import { buildEvolution, forecastGoal, forecastText, monthKey } from '@/lib/evolution'
import { formatCents, formatMonth, todayInBrasilia } from '@/lib/format'
import type { ColorSet } from '@/lib/colors'

export function EvolutionCard({
  groupId,
  goalCents,
  targetDate,
  color,
}: {
  groupId: string
  goalCents: number
  targetDate: string | null
  color: ColorSet
}) {
  const monthly = useMonthlyTotals(groupId)
  const points = useMemo(
    () => buildEvolution(monthly.data ?? [], monthKey(todayInBrasilia())),
    [monthly.data],
  )
  const forecast = useMemo(
    () => forecastGoal(points, goalCents, targetDate),
    [points, goalCents, targetDate],
  )

  return (
    <Card>
      <SectionTitle title="Evolução" />
      {monthly.isLoading && <Skeleton className="h-[200px]" />}
      {monthly.error ? <ErrorBox error={monthly.error} onRetry={() => monthly.refetch()} /> : null}
      {monthly.data && points.length === 0 && (
        <EmptyState
          icon={ChartLine}
          title="O gráfico aparece com o primeiro depósito"
          text="Ele mostra o total mês a mês e quando a meta deve ser batida."
        />
      )}
      {points.length > 0 && (
        <>
          <EvolutionChart
            points={points}
            goalCents={goalCents}
            forecast={forecast}
            strokeClass={color.stroke}
            fillClass={color.fill}
          />
          <p className="mt-3 text-sm text-zinc-600" data-testid="previsao">
            {forecastText(forecast)}
          </p>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium text-emerald-700 hover:text-emerald-800">
              Ver mês a mês
            </summary>
            <table className="num mt-2 w-full text-left">
              <thead className="text-xs text-zinc-500">
                <tr>
                  <th className="py-1 font-medium">Mês</th>
                  <th className="py-1 text-right font-medium">No mês</th>
                  <th className="py-1 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {[...points].reverse().map((p) => (
                  <tr key={p.month}>
                    <td className="py-1.5">{formatMonth(`${p.month}-01`)}</td>
                    <td className={`py-1.5 text-right ${p.net < 0 ? 'text-rose-600' : ''}`}>
                      {p.net < 0 ? '−' : '+'}
                      {formatCents(Math.abs(p.net))}
                    </td>
                    <td className="py-1.5 text-right font-medium">{formatCents(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </Card>
  )
}
