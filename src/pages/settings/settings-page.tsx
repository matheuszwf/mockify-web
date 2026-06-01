import { useRef, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { useSettings } from '@/hooks/use-settings'
import { useRules } from '@/hooks/use-rules'
import { downloadRules, parseRulesFile, readFileAsText } from '@/lib/io'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { Settings } from '@/lib/types'

type SettingsKey = keyof Settings

const ROWS: { key: SettingsKey; title: string; desc: string }[] = [
  { key: 'intercepting', title: 'Global interception', desc: 'Toggle Mockify on every tab' },
  { key: 'logNetwork', title: 'Live Network logging', desc: 'Record traffic into the Live Network feed' },
  { key: 'countBadge', title: 'Count badge on icon', desc: 'Shows intercept count on the extension icon' },
]

export function SettingsPage() {
  const { settings, update } = useSettings()
  const { rules, replaceAll } = useRules()
  const fileInput = useRef<HTMLInputElement>(null)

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

  return (
    <div className="max-w-2xl">
      <Card className="divide-y divide-border">
        {ROWS.map(({ key, title, desc }) => (
          <div key={key} className="flex items-center gap-4 p-4">
            <div className="flex-1">
              <div className="text-sm font-medium">{title}</div>
              <div className="text-xs text-muted-foreground">{desc}</div>
            </div>
            <Switch
              checked={!!settings[key]}
              onCheckedChange={() => update({ [key]: !settings[key] })}
            />
          </div>
        ))}
      </Card>

      <div className="mt-5 flex items-center gap-3">
        <Button variant="outline" onClick={() => downloadRules(rules)}>
          <Download className="h-4 w-4" /> Export rules (.json)
        </Button>
        <Button variant="outline" onClick={() => fileInput.current?.click()}>
          <Upload className="h-4 w-4" /> Import rules
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={onImport}
        />
        <span className="ml-auto font-mono text-xs text-muted-foreground">Mockify Web v2.4.1</span>
      </div>
    </div>
  )
}
