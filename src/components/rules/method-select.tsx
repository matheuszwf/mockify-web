import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { HttpMethod } from '@/lib/types'
import { cn } from '@/lib/utils'
import { MethodBadge } from './method-badge'

const METHOD_BORDER: Record<HttpMethod, string> = {
  GET: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  POST: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  PUT: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  PATCH: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  DELETE: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
}

const OPTS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

export function MethodSelect({
  value,
  onChange,
}: {
  value: HttpMethod
  onChange: (m: HttpMethod) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        className={cn(
          'flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-ring',
          METHOD_BORDER[value],
        )}
      >
        <span className="font-mono">{value}</span>
        <ChevronDown className="h-4 w-4 opacity-70" />
      </button>
      {open && (
        <div className="absolute left-0 top-11 z-30 w-full overflow-hidden rounded-md border border-border bg-popover p-1 shadow-xl">
          {OPTS.map((o) => (
            <button
              key={o}
              type="button"
              onMouseDown={() => {
                onChange(o)
                setOpen(false)
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent"
            >
              <MethodBadge m={o} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
