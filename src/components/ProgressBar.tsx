export function ProgressBar({
  percent,
  barClass = 'bg-emerald-500',
  height = 'h-3',
}: {
  percent: number
  barClass?: string
  height?: string
}) {
  const width = Math.max(0, Math.min(100, percent))
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-200 ${height}`}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`${height} rounded-full ${barClass} transition-all`}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}
