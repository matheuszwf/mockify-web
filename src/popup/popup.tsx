import { useEffect, useState } from 'react'
import { Activity, ExternalLink, Power, Zap } from 'lucide-react'
import { useSettings } from '@/hooks/use-settings'
import { useRules } from '@/hooks/use-rules'
import { APP_VERSION } from '@/lib/version'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { MethodBadge } from '@/components/rules/method-badge'

/** Parses a URL to its origin; returns null for unparseable or non-http(s) URLs. */
function toOrigin(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    return u.origin
  } catch {
    return null
  }
}

export function Popup() {
  const { settings, update } = useSettings()
  const { rules, toggle } = useRules()
  const [currentOrigin, setCurrentOrigin] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      setCurrentOrigin(tab?.url ? toOrigin(tab.url) : null)
    })
  }, [])

  const totalHits = rules.reduce((sum, r) => sum + r.hits, 0)
  const activeRules = rules.filter((r) => r.on)
  const isOriginEnabled = currentOrigin != null && settings.enabledOrigins.includes(currentOrigin)

  const toggleOrigin = () => {
    if (currentOrigin == null) return
    const next = isOriginEnabled
      ? settings.enabledOrigins.filter((o) => o !== currentOrigin)
      : [...settings.enabledOrigins, currentOrigin]
    update({ enabledOrigins: next })
  }

  const openPanel = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/app/index.html') })
  }

  return (
    <div className="flex flex-col bg-background font-sans text-foreground">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-md text-primary"
          style={{ background: 'hsl(145 64% 52% / 0.13)' }}
        >
          <Zap className="h-4 w-4" />
        </div>
        <div className="flex-1 leading-tight">
          <div className="text-[13px] font-semibold tracking-tight">
            Mockify <span className="text-muted-foreground">Web</span>
          </div>
          <div className="font-mono text-[10px] text-muted-foreground">v{APP_VERSION}</div>
        </div>
        <button
          onClick={openPanel}
          className="flex cursor-pointer items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary/20"
          aria-label="Open Mockify"
        >
          Open panel <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
        <Activity className={cn('h-3.5 w-3.5', settings.intercepting ? 'text-primary' : 'text-muted-foreground')} />
        <span><span className="text-foreground">{totalHits}</span> hits</span>
        <span className="text-muted-foreground/50">·</span>
        <span><span className="text-foreground">{rules.length}</span> rules</span>
        <span className="text-muted-foreground/50">·</span>
        <span><span className="text-primary">{activeRules.length} active</span></span>
      </div>

      {/* Global toggles */}
      <div className="divide-y divide-border border-b border-border">
        <div className="flex items-center gap-3 px-4 py-2.5">
          <Power className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1 text-[13px]">Intercepting</span>
          <Switch
            checked={settings.intercepting}
            onCheckedChange={() => update({ intercepting: !settings.intercepting })}
          />
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5">
          <Activity className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1 text-[13px]">Log network</span>
          <Switch
            checked={settings.logNetwork}
            onCheckedChange={() => update({ logNetwork: !settings.logNetwork })}
          />
        </div>
      </div>

      {/* This site */}
      <div className="border-b border-border px-4 py-3">
        <div className="mb-2 text-[10px] font-mono tracking-widest text-muted-foreground">ENABLE ON THIS SITE</div>
        {currentOrigin === undefined ? (
          <p className="text-[12px] text-muted-foreground">Loading…</p>
        ) : currentOrigin === null ? (
          <p className="text-[12px] text-muted-foreground">Not available on this page</p>
        ) : (
          <div className="flex items-center gap-2">
            <span className="flex-1 truncate font-mono text-[12px]">{currentOrigin}</span>
            <Switch
              checked={isOriginEnabled}
              onCheckedChange={toggleOrigin}
              aria-label="Enable on this site"
            />
          </div>
        )}
      </div>

      {/* Rules */}
      <div className="px-4 py-3">
        <div className="mb-2 text-[10px] font-mono tracking-widest text-muted-foreground">RULES</div>
        {rules.length === 0 ? (
          <p className="text-[12px] text-muted-foreground">No rules</p>
        ) : (
          <ul className="flex max-h-[180px] flex-col gap-1 overflow-y-auto">
            {rules.map((rule) => (
              <li key={rule.id} className="flex items-center gap-2">
                <MethodBadge m={rule.method} className="shrink-0 py-0 text-[10px]" />
                <span className="flex-1 truncate text-[12px]">{rule.name}</span>
                <Switch
                  checked={rule.on}
                  onCheckedChange={() => toggle(rule.id)}
                  aria-label={`Toggle ${rule.name}`}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
