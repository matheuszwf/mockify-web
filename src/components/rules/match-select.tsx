import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import type { MatchType } from '@/lib/types'
import { cn } from '@/lib/utils'

const MATCH_OPTS: [MatchType, string][] = [
  ['exact', 'Full URL'],
  ['wildcard', 'Wildcard'],
  ['startsWith', 'Starts with'],
  ['endsWith', 'Ends with'],
]

export function MatchSelect({
  value,
  onChange,
}: {
  value: MatchType
  onChange: (m: MatchType) => void
}) {
  const [open, setOpen] = useState(false)
  const cur = MATCH_OPTS.find((o) => o[0] === value) ?? MATCH_OPTS[1]
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
      >
        <span>{cur[1]}</span>
        <ChevronDown className="h-4 w-4 opacity-70" />
      </button>
      {open && (
        <div className="absolute left-0 top-11 z-30 w-full overflow-hidden rounded-md border border-border bg-popover p-1 shadow-xl">
          {MATCH_OPTS.map(([v, label]) => (
            <button
              key={v}
              type="button"
              onMouseDown={() => {
                onChange(v)
                setOpen(false)
              }}
              className={cn(
                'flex w-full cursor-pointer items-center justify-between rounded px-2 py-1.5 text-left text-sm hover:bg-accent',
                v === value && 'text-primary',
              )}
            >
              {label}
              {v === value && <Check className="h-3.5 w-3.5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
