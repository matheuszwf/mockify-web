import { useEffect, useState } from 'react'
import type { Rule } from '@/lib/types'
import { useRules } from '@/hooks/use-rules'
import { useSettings } from '@/hooks/use-settings'
import { useToastContext } from '@/components/app-shell/toast'
import { Hero } from '@/components/rules/hero'
import { RuleList } from '@/components/rules/rule-list'
import { RuleEditor } from '@/components/rules/rule-editor'

interface RulesPageProps {
  openRuleId?: string
  onRuleOpened?: () => void
}

/** Rules screen: Hero + master-detail (list + editor) with a save toast. */
export function RulesPage({ openRuleId, onRuleOpened }: RulesPageProps = {}) {
  const { rules, add, clone, update, toggle, remove, reorder } = useRules()
  const { settings, update: updateSettings } = useSettings()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Rule | null>(null)
  const [draftFor, setDraftFor] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const { show } = useToastContext()

  useEffect(() => {
    if (openRuleId) {
      // Intentional: sync the selection to an external open request (cross-page nav).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedId(openRuleId)
      onRuleOpened?.()
    }
  }, [openRuleId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Effective selection: explicit pick, else the first rule.
  const effectiveId = selectedId ?? rules[0]?.id ?? null

  // Sync the editable draft to the effective selection during render. Edits keep
  // `draftFor` equal to `effectiveId`, so they are not clobbered.
  // Also re-sync when draft is null but the rule now exists in the loaded list —
  // this recovers from the race where openRuleId arrived before storage finished loading.
  const ruleInList = effectiveId !== null ? (rules.find((x) => x.id === effectiveId) ?? null) : null
  if (effectiveId !== draftFor || (draft === null && ruleInList !== null)) {
    setDraft(ruleInList ? { ...ruleInList } : null)
    setDraftFor(effectiveId)
  }

  const saveDraft = () => {
    if (!draft) return
    update(draft)
    show('Rule saved')
  }

  const deleteRule = () => {
    if (!draft) return
    const next = rules.filter((r) => r.id !== draft.id)
    remove(draft.id)
    setSelectedId(next.length ? next[0].id : null)
  }

  const addRule = () => {
    const nr = add()
    setSelectedId(nr.id)
  }

  const cloneRule = (id: string) => {
    const created = clone(id)
    if (!created) return
    setSelectedId(created.id)
    show('Rule duplicated')
  }

  const toggleRule = (id: string) => {
    const r = rules.find((x) => x.id === id)
    toggle(id)
    if (r) show(r.on ? 'Rule disabled' : 'Rule enabled')
  }

  // Keep the editor's Active badge in sync with toggles made in the list.
  const liveDraft = draft
    ? { ...draft, on: (rules.find((r) => r.id === draft.id) || draft).on }
    : draft

  return (
    <div className="flex flex-col gap-5">
      {!settings.heroDismissed && <Hero onClose={() => updateSettings({ heroDismissed: true })} />}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <RuleList
          rules={rules}
          selectedId={effectiveId}
          filter={filter}
          setFilter={setFilter}
          onSelect={setSelectedId}
          onToggle={toggleRule}
          onClone={cloneRule}
          onAdd={addRule}
          onReorder={reorder}
        />
        <RuleEditor rule={liveDraft} onChange={setDraft} onSave={saveDraft} onDelete={deleteRule} />
      </div>
    </div>
  )
}
