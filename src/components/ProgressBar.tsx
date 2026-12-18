export function ProgressBar({
  percent,
  barClass = 'bg-emerald-500',
  height = 'h-2',
  track = 'bg-zinc-100',
}: {
  percent: number
  barClass?: string
  height?: string
  track?: string
}) {
  const width = Math.max(0, Math.min(100, percent))
  return (
    <div
      className={`w-full overflow-hidden rounded-full ${track} ${height}`}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`${height} rounded-full ${barClass} transition-[width] duration-700 ease-out`}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}

export function ProgressRing({
  percent,
  size = 112,
  stroke = 10,
}: {
  percent: number
  size?: number
  stroke?: number
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(100, percent))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          className="fill-none stroke-white/20"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (p / 100) * c}
          className="fill-none stroke-white transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="num text-2xl font-semibold tracking-tight">
          {percent.toLocaleString('pt-BR', { maximumFractionDigits: percent < 10 ? 1 : 0 })}%
        </span>
        <span className="text-[11px] text-white/70">da meta</span>
      </div>
    </div>
  )
}
