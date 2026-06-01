import { useRef, useState, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { Sidebar, type NavKey } from '@/components/app-shell/sidebar'
import { Header } from '@/components/app-shell/header'
import { RulesPage } from '@/pages/rules/rules-page'
import { LivePage } from '@/pages/live/live-page'
import { SettingsPage } from '@/pages/settings/settings-page'
import { ToastProvider, useToastContext } from '@/components/app-shell/toast'
import { useSettings } from '@/hooks/use-settings'
import { useRules } from '@/hooks/use-rules'
import { useNetworkFeed } from '@/hooks/use-network-feed'
import { Button } from '@/components/ui/button'
import { downloadRules, parseRulesFile, readFileAsText } from '@/lib/io'

const TITLE: Record<NavKey, string> = {
  rules: 'Rules',
  live: 'Live Network',
  settings: 'Settings',
}

/** Resolves the initial view from the URL hash (`#live` / `#settings`), else Rules. */
export function initialNav(): NavKey {
  const hash = typeof location !== 'undefined' ? location.hash.slice(1) : ''
  return hash === 'live' || hash === 'settings' ? hash : 'rules'
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  )
}

function AppShell() {
  const [nav, setNav] = useState<NavKey>(initialNav)
  const [pendingRule, setPendingRule] = useState<string | null>(null)
  const { settings, update } = useSettings()
  const { rules, replaceAll } = useRules()
  const { show } = useToastContext()
  const feed = useNetworkFeed(settings.logNetwork)
  const fileInput = useRef<HTMLInputElement>(null)

  const intercepting = settings.intercepting
  const setIntercepting = (v: boolean) => {
    update({ intercepting: v })
    show(v ? 'Intercepting enabled' : 'Interception paused', v ? 'success' : 'warning')
  }
  const onOpenRule = (id: string) => {
    setNav('rules')
    setPendingRule(id)
  }

  const badge = nav === 'rules' ? {
    hits: rules.reduce((s, r) => s + r.hits, 0),
    intercepts: rules.filter((r) => r.resOn).reduce((s, r) => s + r.hits, 0),
    active: rules.filter((r) => r.on).length,
  } : null

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      replaceAll(parseRulesFile(await readFileAsText(file)))
    } catch (err) {
      alert(`Import failed: ${err instanceof Error ? err.message : 'unknown error'}`)
    }
  }

  const headerActions = nav === 'rules' ? (
    <>
      <Button variant="ghost" size="sm" onClick={() => downloadRules(rules)}>
        <Download className="h-4 w-4" /> Export
      </Button>
      <Button variant="ghost" size="sm" onClick={() => fileInput.current?.click()}>
        <Upload className="h-4 w-4" /> Import
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={onImport}
      />
    </>
  ) : null

  return (
    <div className="flex h-screen overflow-hidden bg-background font-sans text-foreground">
      <Sidebar nav={nav} setNav={setNav} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={TITLE[nav]}
          badge={badge}
          intercepting={intercepting}
          setIntercepting={setIntercepting}
        >
          {headerActions}
        </Header>
        <div className="flex-1 overflow-y-auto p-6">
          {nav === 'rules' && (
            <RulesPage
              openRuleId={pendingRule ?? undefined}
              onRuleOpened={() => setPendingRule(null)}
            />
          )}
          {nav === 'live' && <LivePage feed={feed} onOpenRule={onOpenRule} />}
          {nav === 'settings' && <SettingsPage />}
        </div>
      </div>
    </div>
  )
}
