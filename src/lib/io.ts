import type { Rule } from './types'
import { createRule } from './types'

const EXPORT_VERSION = 1

interface RulesFile {
  app: 'mockify-web'
  version: number
  exportedAt: string
  rules: Rule[]
}

export function serializeRules(rules: Rule[]): string {
  const file: RulesFile = {
    app: 'mockify-web',
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    rules,
  }
  return JSON.stringify(file, null, 2)
}

function normalizeRule(raw: unknown, index: number): Rule {
  if (typeof raw !== 'object' || raw === null) throw new Error('Rule must be an object')
  const r = raw as Record<string, unknown>
  if (typeof r.url !== 'string' || !r.url) throw new Error('Rule is missing a "url"')
  const id = typeof r.id === 'string' && r.id ? r.id : `r${Date.now()}_${index}`
  return { ...createRule(id), ...(r as Partial<Rule>), id }
}

export function parseRulesFile(text: string): Rule[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('File is not valid JSON')
  }
  const rules = Array.isArray(data)
    ? data
    : typeof data === 'object' && data !== null && Array.isArray((data as RulesFile).rules)
      ? (data as RulesFile).rules
      : null
  if (!rules) throw new Error('No rules array found in file')
  return rules.map((r, i) => normalizeRule(r, i))
}

export function downloadRules(rules: Rule[], filename = 'mockify-rules.json'): void {
  const blob = new Blob([serializeRules(rules)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function readFileAsText(file: File): Promise<string> {
  return file.text()
}
