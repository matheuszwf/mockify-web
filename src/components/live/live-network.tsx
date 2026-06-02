import { useEffect, useMemo, useState } from 'react'
import { Activity, Check, ChevronDown, Filter, Link, Search, Trash2, X, Zap } from 'lucide-react'
import type { NetworkEvent, Rule } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MethodBadge } from '@/components/rules/method-badge'
import { StatusBadge } from '@/components/rules/status-badge'

const COLS = 'grid-cols-[84px_70px_minmax(0,1fr)_60px_72px_92px] gap-x-4'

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
  const [originFilter, setOriginFilter] = useState('all')
  const [originOpen, setOriginOpen] = useState(false)

  const ruleMap = useMemo(() => new Map(rules.map((r) => [r.id, r])), [rules])

  // Derive unique origins from the full feed buffer for the filter dropdown.
  const uniqueOrigins = useMemo(() => {
    const seen = new Set<string>()
    for (const ev of feed) {
      if (ev.tabUrl) seen.add(ev.tabUrl)
    }
    return Array.from(seen).sort()
  }, [feed])

  // When the feed is cleared the origin filter resets.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (feed.length === 0) setOriginFilter('all')
  }, [feed.length])

  const afterOriginFilter =
    originFilter === 'all' ? shown : shown.filter((ev) => ev.tabUrl === originFilter)

  const filtered = query
    ? afterOriginFilter.filter((ev) => {
        const rule = ev.mock && ev.ruleId ? (ruleMap.get(ev.ruleId) ?? null) : null
        const q = query.toLowerCase()
        return (
          ev.url.toLowerCase().includes(q) ||
          ev.m.toLowerCase().includes(q) ||
          String(ev.s).includes(q) ||
          (rule?.name.toLowerCase().includes(q) ?? false)
        )
      })
    : afterOriginFilter

  return (
    <TooltipProvider>
      <Card className="overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-3.5">
          <Activity className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">Live network</span>

          {/* Inline search */}
          <div className="relative ml-2 flex items-center">
            <Search className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rule"
              className="w-48 pl-7 pr-6 font-mono text-[12px] placeholder:text-muted-foreground/60"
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

          {/* Origin filter */}
          <div className="relative ml-2">
            <button
              type="button"
              onClick={() => setOriginOpen((o) => !o)}
              onBlur={() => setTimeout(() => setOriginOpen(false), 120)}
              className="flex h-9 min-w-[160px] cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 font-mono text-[12px] shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <span className="truncate">
                {originFilter === 'all' ? 'All origins' : originFilter}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </button>
            {originOpen && (
              <div className="absolute left-0 top-11 z-30 min-w-full overflow-hidden rounded-md border border-border bg-popover p-1 shadow-xl">
                {(['all', ...uniqueOrigins] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onMouseDown={() => {
                      setOriginFilter(o)
                      setOriginOpen(false)
                    }}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded px-2 py-1.5 text-left font-mono text-[12px] hover:bg-accent',
                      o === originFilter && 'text-primary',
                    )}
                  >
                    {o === 'all' ? 'All origins' : o}
                    {o === originFilter && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                ))}
              </div>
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
        <div
          className={cn(
            'grid border-b border-border px-5 py-2 font-mono text-[10px] tracking-widest text-muted-foreground',
            COLS,
          )}
        >
          <div>TIME</div>
          <div>METHOD</div>
          <div>URL</div>
          <div>STATUS</div>
          <div>LATENCY</div>
          <div>SOURCE</div>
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
                <span>
                  <MethodBadge m={ev.m} />
                </span>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-mono text-[13px] text-foreground/90">
                    {ev.url}
                  </span>
                  {rule && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => onOpenRule(rule.id)}
                          aria-label="Go to rule"
                          className="inline-flex min-w-0 shrink cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 py-1 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary"
                        >
                          <Link className="h-3 w-3 shrink-0" />
                          <span className="truncate font-mono text-[11px]">{rule.name}</span>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Go to rule</TooltipContent>
                    </Tooltip>
                  )}
                </span>
                <span>
                  <StatusBadge s={ev.s} />
                </span>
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
                    <span className="inline-flex items-center gap-1 rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-xs font-medium leading-tight text-primary">
                      <Zap className="h-2.5 w-2.5" fill="currentColor" />
                      MOCKED
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-md border border-border px-2 py-0.5 font-mono text-xs font-medium leading-tight text-muted-foreground">
                      PASS
                    </span>
                  )}
                </span>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center border-t border-border px-5 py-2.5">
          <span className="font-mono text-[11px] text-muted-foreground">
            buffer: {feedCap} events
          </span>
          <span className="ml-auto font-mono text-[11px] text-muted-foreground">
            {feed.length} captured
          </span>
        </div>
      </Card>
    </TooltipProvider>
  )
}
