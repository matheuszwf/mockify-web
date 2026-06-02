import { useState } from 'react'
import { Check, Download, List, Trash2, Upload } from 'lucide-react'
import type { Rule } from '@/lib/types'
import { MATCH_PLACEHOLDER } from '@/lib/types'
import { validateJsonBody } from '@/lib/json-validation'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { MethodBadge } from './method-badge'
import { CapBadge } from './cap-badge'
import { Field } from './field'
import { MethodSelect } from './method-select'
import { MatchSelect } from './match-select'
import { CodeEditor } from './code-editor'
import { HeaderRows } from './header-rows'
import { ModeToggle, MergeHint } from './mode-toggle'
import { EnableBanner, SectionLabel } from './enable-banner'

interface RuleEditorProps {
  rule: Rule | null
  onChange: (rule: Rule) => void
  onSave: () => void
  onDelete: () => void
}

export function RuleEditor({ rule, onChange, onSave, onDelete }: RuleEditorProps) {
  const [tab, setTab] = useState<'response' | 'request'>('response')
  // Reset to the Response tab when the selected rule changes (adjust during render).
  const [tabFor, setTabFor] = useState<string | null>(rule?.id ?? null)
  if (rule && tabFor !== rule.id) {
    setTab('response')
    setTabFor(rule.id)
  }

  if (!rule) {
    return (
      <Card className="flex items-center justify-center p-10 text-sm text-muted-foreground">
        No mock selected
      </Card>
    )
  }

  const set = (patch: Partial<Rule>) => onChange({ ...rule, ...patch })
  const resOn = rule.resOn !== false
  const resHeadersOn = rule.resHeadersOn !== false
  const reqHeadersOn = !!rule.reqHeadersOn
  const responseActive = resOn || resHeadersOn
  const requestActive = rule.reqOn || reqHeadersOn

  // Block save while an enabled JSON body is malformed; empty/non-JSON never blocks.
  const bodyError = resOn ? validateJsonBody(rule.body, rule.contentType) : null
  const reqBodyError = rule.reqOn ? validateJsonBody(rule.reqBody, rule.reqContentType) : null
  const hasError = !!bodyError || !!reqBodyError

  const tabs: [typeof tab, string, boolean, boolean][] = [
    ['response', 'Response', responseActive, !!bodyError],
    ['request', 'Request', requestActive, !!reqBodyError],
  ]

  return (
    <Card className="flex flex-col overflow-hidden">
      {/* title bar */}
      <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
        <MethodBadge m={rule.method} className="px-2 py-0.5 text-[11px]" />
        <span className="flex-1 truncate text-[15px] font-medium">{rule.name || rule.url}</span>
        {requestActive && <CapBadge t="REQ" />}
        {responseActive && <CapBadge t="RES" />}
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight',
            rule.on
              ? 'border-primary/30 bg-primary/10 text-primary'
              : 'border-border text-muted-foreground',
          )}
        >
          <span
            className={cn('h-1.5 w-1.5 rounded-full', rule.on ? 'bg-primary' : 'bg-muted-foreground')}
          />
          {rule.on ? 'Active' : 'Inactive'}
        </span>
      </div>

      {/* fields */}
      <div className="flex flex-col gap-4 border-b border-border p-5">
        <Field label="NAME">
          <Input
            value={rule.name || ''}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="e.g. Current user"
          />
        </Field>
        <div className="grid grid-cols-[120px_150px_1fr] gap-3">
          <Field label="METHOD">
            <MethodSelect value={rule.method} onChange={(m) => set({ method: m })} />
          </Field>
          <Field label="MATCH TYPE">
            <MatchSelect value={rule.match || 'wildcard'} onChange={(m) => set({ match: m })} />
          </Field>
          <Field label="URL PATTERN">
            <Input
              value={rule.url}
              onChange={(e) => set({ url: e.target.value })}
              placeholder={MATCH_PLACEHOLDER[rule.match || 'wildcard']}
              className="font-mono text-[13px]"
            />
          </Field>
        </div>
      </div>

      {/* tabs */}
      <div className="flex items-center gap-1 border-b border-border px-4 pt-2">
        {tabs.map(([id, label, on, err]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            style={{ borderColor: tab === id ? 'hsl(145 64% 52%)' : 'transparent' }}
            className={cn(
              '-mb-px flex cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2.5 text-[13px] font-medium',
              tab === id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                err ? 'bg-rose-500' : on ? 'bg-primary' : 'bg-border',
              )}
            />
          </button>
        ))}
      </div>

      {/* tab body */}
      <div className="min-h-[280px] flex-1 p-5">
        {tab === 'response' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-3 rounded-md border border-border bg-background/40 p-3.5">
                <Download className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <div className="text-[13px] font-medium">Mock response</div>
                  <div className="text-[11px] text-muted-foreground">
                    Return a fake response instead of calling the server
                  </div>
                </div>
                {resOn && (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="font-mono text-[10px] tracking-widest text-muted-foreground">
                        STATUS
                      </label>
                      <div className="w-[64px]">
                        <Input
                          value={rule.status}
                          onChange={(e) => set({ status: +e.target.value || 0 })}
                          className="h-9 font-mono text-[13px]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="font-mono text-[10px] tracking-widest text-muted-foreground">
                        DELAY
                      </label>
                      <div className="w-[72px]">
                        <Input
                          value={rule.delay}
                          onChange={(e) => set({ delay: +e.target.value || 0 })}
                          className="h-9 font-mono text-[13px]"
                        />
                      </div>
                    </div>
                    <div className="ml-1 h-6 w-px bg-border" />
                  </div>
                )}
                <Switch checked={resOn} onCheckedChange={() => set({ resOn: !resOn })} />
              </div>
              {resOn && (
                <div>
                  <SectionLabel>RESPONSE BODY</SectionLabel>
                  <CodeEditor
                    value={rule.body}
                    onChange={(v) => set({ body: v })}
                    placeholder="// empty body"
                    error={bodyError}
                  />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-5">
              <EnableBanner
                icon={List}
                tone="text-primary"
                title="Mock response headers"
                desc="Add or override headers on the returned response"
                on={resHeadersOn}
                onToggle={() => set({ resHeadersOn: !resHeadersOn })}
              />
              {resHeadersOn && (
                <div>
                  <SectionLabel
                    right={
                      <ModeToggle
                        value={rule.resHeadersMode || 'merge'}
                        onChange={(m) => set({ resHeadersMode: m })}
                      />
                    }
                  >
                    RESPONSE HEADERS
                  </SectionLabel>
                  <HeaderRows rows={rule.headers} onChange={(headers) => set({ headers })} />
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'request' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-5">
              <EnableBanner
                icon={Upload}
                tone="text-sky-400"
                title="Rewrite request payload"
                desc="Inject or merge a body before the request leaves the browser"
                on={rule.reqOn}
                onToggle={() => set({ reqOn: !rule.reqOn })}
              />
              {rule.reqOn && (
                <div>
                  <SectionLabel
                    right={
                      <ModeToggle
                        value={rule.reqBodyMode || 'merge'}
                        onChange={(m) => set({ reqBodyMode: m })}
                      />
                    }
                  >
                    REQUEST PAYLOAD
                  </SectionLabel>
                  <CodeEditor
                    value={rule.reqBody}
                    onChange={(v) => set({ reqBody: v })}
                    placeholder="// define the body to inject"
                    error={reqBodyError}
                  />
                  <MergeHint mode={rule.reqBodyMode || 'merge'} />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-5">
              <EnableBanner
                icon={List}
                tone="text-sky-400"
                title="Rewrite request headers"
                desc="Add or override headers on the outgoing request"
                on={reqHeadersOn}
                onToggle={() => set({ reqHeadersOn: !reqHeadersOn })}
              />
              {reqHeadersOn && (
                <div>
                  <SectionLabel
                    right={
                      <ModeToggle
                        value={rule.reqHeadersMode || 'merge'}
                        onChange={(m) => set({ reqHeadersMode: m })}
                      />
                    }
                  >
                    REQUEST HEADERS
                  </SectionLabel>
                  <HeaderRows rows={rule.reqHeaders} onChange={(reqHeaders) => set({ reqHeaders })} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* footer */}
      <div className="flex items-center gap-2 border-t border-border px-5 py-3.5">
        <span className="font-mono text-[11px] text-muted-foreground">rule_id: {rule.id}</span>
        <Button
          variant="ghost"
          onClick={onDelete}
          className="ml-auto text-muted-foreground hover:bg-rose-500/10 hover:text-rose-400"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
        <Button
          onClick={() => {
            if (!hasError) onSave()
          }}
          disabled={hasError}
        >
          <Check className="h-4 w-4" />
          Save rule
        </Button>
      </div>
    </Card>
  )
}
