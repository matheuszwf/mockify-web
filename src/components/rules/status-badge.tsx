import { cn } from '@/lib/utils'

function statusTone(s: number): string {
  const d = String(s)[0]
  if (s === 204 || s === 304) return 'text-sky-400 bg-sky-500/10 border-sky-500/20'
  if (d === '2') return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
  if (d === '3') return 'text-sky-400 bg-sky-500/10 border-sky-500/20'
  if (d === '4') return 'text-amber-400 bg-amber-500/10 border-amber-500/20'
  return 'text-rose-400 bg-rose-500/10 border-rose-500/20'
}

export function StatusBadge({ s, className }: { s: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium leading-tight',
        statusTone(s),
        className,
      )}
    >
      {s}
    </span>
  )
}
