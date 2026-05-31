import { cn } from '@/lib/utils'
import type { HttpMethod } from '@/lib/types'

const METHOD: Record<HttpMethod, string> = {
  GET: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  POST: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  PUT: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  PATCH: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  DELETE: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
}

export function MethodBadge({ m, className }: { m: HttpMethod; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium leading-tight tracking-wide',
        METHOD[m],
        className,
      )}
    >
      {m}
    </span>
  )
}
