import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { EvolutionPoint, GoalForecast } from '@/lib/evolution'
import { axisMonthLabel, formatCompactCents, shiftMonth } from '@/lib/evolution'
import { formatCents, formatMonth } from '@/lib/format'

/** Previsão entra no desenho só se cair em até 2 anos; mais longe, só no texto */
export const MAX_DRAWN_FORECAST_MONTHS = 24

const HEIGHT = 200
const PAD = { top: 26, right: 12, bottom: 26, left: 12 }

/** Largura do elemento, acompanhando a tela (600 onde não há ResizeObserver) */
function useWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width)
      if (w > 0) setWidth(w)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

type Props = {
  points: EvolutionPoint[]
  goalCents: number
  forecast: GoalForecast
  /** classes da cor da caixinha (stroke-*, fill-*) */
  strokeClass: string
  fillClass: string
  /** largura antes de medir a tela (e nos testes) */
  initialWidth?: number
}

/**
 * Linha do total da caixinha mês a mês, com a meta tracejada e, quando há ritmo, a previsão
 * (tracejada) até o mês em que a meta deve ser batida. Toque ou passe o mouse para ver cada mês.
 */
export function EvolutionChart({
  points,
  goalCents,
  forecast,
  strokeClass,
  fillClass,
  initialWidth = 600,
}: Props) {
  const [ref, width] = useWidth(initialWidth)
  const [active, setActive] = useState<number | null>(null)

  const last = points[points.length - 1]
  const drawForecast =
    forecast.status === 'on-track' && forecast.monthsAhead <= MAX_DRAWN_FORECAST_MONTHS
  // meses no eixo x: do primeiro ponto até o último, ou até o mês previsto
  const spanMonths = drawForecast ? points.length - 1 + forecast.monthsAhead : points.length - 1
  const slots = Math.max(spanMonths, 1)

  const plotW = width - PAD.left - PAD.right
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const maxTotal = Math.max(...points.map((p) => p.total), 0)
  const yMax = Math.max(goalCents, maxTotal, 1) * 1.08

  const x = (i: number) =>
    spanMonths === 0 ? PAD.left + plotW / 2 : PAD.left + (i / slots) * plotW
  const y = (cents: number) => PAD.top + plotH - (Math.max(cents, 0) / yMax) * plotH
  const baseY = y(0)
  const goalY = y(goalCents)
  // com a meta batida a linha passa por cima da meta no fim; o rótulo vai para o começo
  const goalReached = last.total >= goalCents

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.total)}`).join(' ')
  const area =
    points.length > 1 ? `${line} L${x(points.length - 1)},${baseY} L${x(0)},${baseY} Z` : ''

  // até 6 rótulos de mês no eixo, sempre com o primeiro e o último ponto real
  const step = Math.max(1, Math.ceil((spanMonths + 1) / 6))
  const ticks: { i: number; month: string }[] = []
  for (let i = 0; i <= spanMonths; i += step) {
    ticks.push({
      i,
      month: i < points.length ? points[i].month : shiftMonth(last.month, i - (points.length - 1)),
    })
  }
  const lastTick = ticks[ticks.length - 1]
  if (lastTick.i !== spanMonths) {
    if (spanMonths - lastTick.i < step * 0.6 && ticks.length > 1) ticks.pop()
    ticks.push({
      i: spanMonths,
      month: shiftMonth(points[0].month, spanMonths),
    })
  }

  function pick(clientX: number, rect: DOMRect) {
    const px = ((clientX - rect.left) / rect.width) * width
    const raw = spanMonths === 0 ? 0 : Math.round(((px - PAD.left) / plotW) * slots)
    setActive(Math.max(0, Math.min(points.length - 1, raw)))
  }

  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const cur = active ?? points.length - 1
      const next = e.key === 'ArrowRight' ? cur + 1 : cur - 1
      setActive(Math.max(0, Math.min(points.length - 1, next)))
    } else if (e.key === 'Escape') {
      setActive(null)
    }
  }

  const a = active !== null ? points[active] : null
  const tipLeft = a ? Math.min(Math.max(x(active!), 80), width - 80) : 0

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={`Gráfico do total guardado mês a mês. Hoje: ${formatCents(last.total)}, meta de ${formatCents(goalCents)}.`}
        tabIndex={0}
        className="block touch-pan-y rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        onPointerMove={(e: PointerEvent<SVGSVGElement>) =>
          pick(e.clientX, e.currentTarget.getBoundingClientRect())
        }
        onPointerDown={(e: PointerEvent<SVGSVGElement>) =>
          pick(e.clientX, e.currentTarget.getBoundingClientRect())
        }
        onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        onFocus={() => setActive(points.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKey}
      >
        {/* linha de base e meta */}
        <line
          x1={PAD.left}
          x2={width - PAD.right}
          y1={baseY}
          y2={baseY}
          className="stroke-zinc-200"
          strokeWidth={1}
        />
        <line
          x1={PAD.left}
          x2={width - PAD.right}
          y1={goalY}
          y2={goalY}
          className="stroke-zinc-400"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        <text
          x={goalReached ? PAD.left : width - PAD.right}
          y={goalY - 7}
          textAnchor={goalReached ? 'start' : 'end'}
          className="fill-zinc-500 text-[11px] font-medium"
        >
          Meta {formatCompactCents(goalCents)}
        </text>

        {/* área e linha do total */}
        {area && <path d={area} className={fillClass} fillOpacity={0.1} />}
        {points.length > 1 && (
          <path
            d={line}
            fill="none"
            className={strokeClass}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* previsão até a meta */}
        {drawForecast && (
          <>
            <line
              x1={x(points.length - 1)}
              y1={y(last.total)}
              x2={x(spanMonths)}
              y2={goalY}
              className={strokeClass}
              strokeWidth={2}
              strokeDasharray="2 5"
              strokeLinecap="round"
              opacity={0.7}
              data-testid="linha-previsao"
            />
            <circle
              cx={x(spanMonths)}
              cy={goalY}
              r={4}
              className={`${strokeClass} fill-white`}
              strokeWidth={2}
            />
          </>
        )}

        {/* cursor do mês escolhido */}
        {a && (
          <line
            x1={x(active!)}
            x2={x(active!)}
            y1={PAD.top - 6}
            y2={baseY}
            className="stroke-zinc-300"
            strokeWidth={1}
          />
        )}

        {/* ponto do mês atual (ou do escolhido) */}
        {(a ? [active!] : [points.length - 1]).map((i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(points[i].total)}
            r={5}
            className={`${fillClass} stroke-white`}
            strokeWidth={2}
          />
        ))}

        {/* meses */}
        {ticks.map((t, k) => (
          <text
            key={t.i}
            x={x(t.i)}
            y={HEIGHT - 8}
            textAnchor={
              spanMonths === 0
                ? 'middle'
                : t.i === 0
                  ? 'start'
                  : k === ticks.length - 1 && t.i === spanMonths
                    ? 'end'
                    : 'middle'
            }
            className="fill-zinc-400 text-[11px]"
          >
            {axisMonthLabel(t.month, k === 0 || t.month.endsWith('-01'))}
          </text>
        ))}
      </svg>

      {a && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs shadow-float"
          style={{ left: tipLeft }}
        >
          <p className="font-medium text-zinc-900">{formatMonth(`${a.month}-01`)}</p>
          <p className="num text-zinc-600">
            Total <span className="font-semibold text-zinc-900">{formatCents(a.total)}</span>
          </p>
          <p className="num text-zinc-500">
            No mês {a.net >= 0 ? '+' : '−'}
            {formatCents(Math.abs(a.net))}
          </p>
        </div>
      )}
    </div>
  )
}
