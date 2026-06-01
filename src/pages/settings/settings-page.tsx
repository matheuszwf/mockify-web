import { useRef, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { APP_VERSION } from '@/lib/version'
import { useSettings } from '@/hooks/use-settings'
import { useRules } from '@/hooks/use-rules'
import { useToastContext } from '@/components/app-shell/toast'
import { downloadRules, parseRulesFile, readFileAsText } from '@/lib/io'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { Settings } from '@/lib/types'

type SettingsKey = keyof Settings
type ToastTone = 'success' | 'warning'

const ROWS: { key: SettingsKey; title: string; desc: string; msgOn: string; msgOff: string; toneOff: ToastTone }[] = [
  {
    key: 'intercepting',
    title: 'Global interception',
    desc: 'Toggle Mockify on every tab',
    msgOn: 'Intercepting enabled',
    msgOff: 'Interception paused',
    toneOff: 'warning',
  },
  {
    key: 'logNetwork',
    title: 'Live Network logging',
    desc: 'Record traffic into the Live Network feed',
    msgOn: 'Live Network logging enabled',
    msgOff: 'Live Network logging disabled',
    toneOff: 'success',
  },
]

export function SettingsPage() {
  const { settings, update } = useSettings()
  const { rules, replaceAll } = useRules()
  const { show } = useToastContext()
  const fileInput = useRef<HTMLInputElement>(null)

  const toggle = (key: SettingsKey, row: typeof ROWS[number]) => {
    const next = !settings[key]
    update({ [key]: next })
    show(next ? row.msgOn : row.msgOff, next ? 'success' : row.toneOff)
  }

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
        {ROWS.map((row) => (
          <div key={row.key} className="flex items-center gap-4 p-4">
            <div className="flex-1">
              <div className="text-sm font-medium">{row.title}</div>
              <div className="text-xs text-muted-foreground">{row.desc}</div>
            </div>
            <Switch
              checked={!!settings[row.key]}
              onCheckedChange={() => toggle(row.key, row)}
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
        <span className="ml-auto font-mono text-xs text-muted-foreground">Mockify Web v{APP_VERSION}</span>
      </div>
    </div>
  )
}
