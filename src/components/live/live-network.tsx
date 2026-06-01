import { useMemo, useState } from 'react'
import { Activity, Filter, Link, Search, Trash2, X, Zap } from 'lucide-react'
import type { NetworkEvent, Rule } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { MethodBadge } from '@/components/rules/method-badge'
import { StatusBadge } from '@/components/rules/status-badge'

const COLS = 'grid-cols-[84px_60px_minmax(0,1fr)_60px_72px_92px_120px] gap-x-4'

interface LiveNetworkProps {
  feed: NetworkEvent[]
  shown: NetworkEvent[]
  rules: Rule[]
  mockedOnly: boolean
  setMockedOnly: (v: boolean) => void
  onClear: () => void
  onOpenRule: (id: string) => void
  feedCap: number
}

export function LiveNetwork({
  feed,
  shown,
  rules,
  mockedOnly,
  setMockedOnly,
  onClear,
  onOpenRule,
  feedCap,
}: LiveNetworkProps) {
  const [query, setQuery] = useState('')

  const ruleMap = useMemo(() => new Map(rules.map((r) => [r.id, r])), [rules])

  const filtered = query
    ? shown.filter((ev) => {
        const rule = ev.mock && ev.ruleId ? (ruleMap.get(ev.ruleId) ?? null) : null
        const q = query.toLowerCase()
        return (
          ev.url.toLowerCase().includes(q) ||
          ev.m.toLowerCase().includes(q) ||
          String(ev.s).includes(q) ||
          (rule?.name.toLowerCase().includes(q) ?? false)
        )
      })
    : shown

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-border px-5 py-3.5">
        <Activity className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold">Live network</span>
        <span className="font-mono text-[11px] text-muted-foreground">{feed.length} events</span>

        {/* Inline search */}
        <div className="relative ml-2 flex items-center">
          <Search className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by URL, method, status, rule…"
            className="h-7 w-56 rounded-md border border-border bg-input pl-7 pr-6 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-ring"
          />
          {query && (
            <button
              aria-label="Clear search"
              onClick={() => setQuery('')}
              className="absolute right-1.5 cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setMockedOnly(!mockedOnly)}
            className={cn(
              'flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs hover:bg-accent',
              mockedOnly ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            <Filter className="h-3.5 w-3.5" /> Mocked only
          </button>
          <button
            onClick={onClear}
            className="flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      </div>

      {/* Column headers */}
      <div className={cn('grid border-b border-border px-5 py-2 font-mono text-[10px] tracking-widest text-muted-foreground', COLS)}>
        <div>TIME</div>
        <div>METHOD</div>
        <div>URL</div>
        <div>STATUS</div>
        <div>LATENCY</div>
        <div>SOURCE</div>
        <div>RULE</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border/50">
        {filtered.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            {query ? 'No events match the search.' : 'Buffer empty — waiting for requests…'}
          </div>
        )}
        {filtered.map((ev) => {
          const rule = ev.mock && ev.ruleId ? (ruleMap.get(ev.ruleId) ?? null) : null
          return (
            <div key={ev.id} className={cn('grid items-center px-5 py-2.5 text-sm', COLS)}>
              <span className="font-mono text-[12px] text-muted-foreground">{ev.t}</span>
              <span><MethodBadge m={ev.m} /></span>
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate font-mono text-[13px] text-foreground/90">{ev.url}</span>
                {rule && (
                  <span className="group/tt relative inline-flex shrink-0">
                    <button
                      onClick={() => onOpenRule(rule.id)}
                      aria-label="Go to rule"
                      className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary"
                    >
                      <Link className="h-3.5 w-3.5" />
                    </button>
                    <span className="pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-[10px] font-medium text-foreground opacity-0 shadow-md transition-opacity group-hover/tt:opacity-100">
                      Go to rule
                    </span>
                  </span>
                )}
              </span>
              <span><StatusBadge s={ev.s} /></span>
              <span
                className={cn(
                  'font-mono text-[12px]',
                  ev.ms != null && ev.ms > 500 ? 'text-amber-400' : 'text-muted-foreground',
                )}
              >
                {ev.ms != null ? `${ev.ms}ms` : '—'}
              </span>
              <span>
                {ev.mock ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-primary/20 bg-primary/10 px-1.5 py-0 text-[10px] leading-tight text-primary">
                    <Zap className="h-2.5 w-2.5" fill="currentColor" />
                    MOCKED
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-md border border-border px-1.5 py-0 text-[10px] leading-tight text-muted-foreground">
                    PASS
                  </span>
                )}
              </span>
              <span className="group/rule relative min-w-0">
                {rule && (
                  <>
                    <span className="block max-w-[120px] truncate font-mono text-[12px] text-muted-foreground">
                      {rule.name}
                    </span>
                    <span className="pointer-events-none absolute left-0 top-full z-10 mt-1 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-[10px] font-medium text-foreground opacity-0 shadow-md transition-opacity group-hover/rule:opacity-100">
                      {rule.name}
                    </span>
                  </>
                )}
              </span>
            </div>
          )
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center border-t border-border px-5 py-2.5">
        <span className="font-mono text-[11px] text-muted-foreground">buffer: {feedCap} events</span>
        <span className="ml-auto font-mono text-[11px] text-muted-foreground">
          {feed.length} captured
        </span>
      </div>
    </Card>
  )
}
