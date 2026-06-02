import { useCallback, useEffect, useState } from 'react'
import type { HeaderRow, Rule } from '@/lib/types'
import { createRule } from '@/lib/types'
import { getRules, setRules, subscribe } from '@/lib/storage'

/**
 * Loads the rule list from storage and exposes mutations that update local state
 * and persist back to `chrome.storage.local`. Order = priority. External writes
 * (background hit counts, other tabs) are reflected live via the subscription.
 */
export function useRules() {
  const [rules, setRulesState] = useState<Rule[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getRules().then((loaded) => {
      if (active) {
        setRulesState(loaded)
        setLoading(false)
      }
    })
    const unsubscribe = subscribe((change) => {
      if (change.rules) setRulesState(change.rules)
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  /** Applies a transform, updates state, and persists the result. */
  const commit = useCallback((transform: (rules: Rule[]) => Rule[]) => {
    setRulesState((prev) => {
      const next = transform(prev)
      void setRules(next)
      return next
    })
  }, [])

  const add = useCallback((): Rule => {
    const rule = createRule('r' + crypto.randomUUID().slice(0, 8))
    commit((rs) => [rule, ...rs])
    return rule
  }, [commit])

  /**
   * Duplicates a rule: fresh id, "(copy)" name, disabled, hit count reset. The
   * clone is inserted right after its source and is returned (or `null` if the
   * id is unknown). It starts disabled so it can never double-match the original.
   */
  const clone = useCallback(
    (id: string): Rule | null => {
      const source = rules.find((r) => r.id === id)
      if (!source) return null
      const copy: Rule = {
        ...source,
        id: 'r' + crypto.randomUUID().slice(0, 8),
        name: `${source.name} (copy)`,
        on: false,
        hits: 0,
        headers: source.headers.map((h) => h.slice() as HeaderRow),
        reqHeaders: source.reqHeaders.map((h) => h.slice() as HeaderRow),
      }
      commit((rs) => {
        const i = rs.findIndex((r) => r.id === id)
        if (i === -1) return [...rs, copy]
        const next = rs.slice()
        next.splice(i + 1, 0, copy)
        return next
      })
      return copy
    },
    [rules, commit],
  )

  const update = useCallback(
    (rule: Rule) => commit((rs) => rs.map((r) => (r.id === rule.id ? rule : r))),
    [commit],
  )

  const toggle = useCallback(
    (id: string) => commit((rs) => rs.map((r) => (r.id === id ? { ...r, on: !r.on } : r))),
    [commit],
  )

  const remove = useCallback((id: string) => commit((rs) => rs.filter((r) => r.id !== id)), [commit])

  const reorder = useCallback(
    (draggedId: string, targetId: string) =>
      commit((rs) => {
        if (draggedId === targetId) return rs
        const from = rs.findIndex((r) => r.id === draggedId)
        const to = rs.findIndex((r) => r.id === targetId)
        if (from === -1 || to === -1) return rs
        const next = rs.slice()
        const [moved] = next.splice(from, 1)
        next.splice(to, 0, moved)
        return next
      }),
    [commit],
  )

  const replaceAll = useCallback((next: Rule[]) => commit(() => next), [commit])

  return { rules, loading, add, clone, update, toggle, remove, reorder, replaceAll }
}
