import type { MatchType, Rule } from './types'

/** The page origin, when running in a DOM context; `undefined` otherwise. */
function pageOrigin(): string | undefined {
  return typeof location !== 'undefined' ? location.origin : undefined
}

/**
 * Builds both forms of the request URL so a pattern written either as a path (`/api/x`) or a full
 * URL (`https://host/api/x`) matches regardless of how the page issued the request:
 * - `rel` — `pathname + search` (origin stripped), so path patterns match any origin.
 * - `abs` — resolved against the page origin, so full-URL patterns match even when the page called
 *   `fetch('/path')` (which the patch sees as a relative string).
 */
function requestForms(url: string): { rel: string; abs: string } {
  let abs = url
  try {
    abs = new URL(url, pageOrigin()).href
  } catch {
    abs = url
  }
  let rel = url
  try {
    const u = new URL(abs)
    rel = u.pathname + u.search
  } catch {
    rel = url
  }
  return { rel, abs }
}

export function matchesUrl(pattern: string, matchType: MatchType, url: string): boolean {
  if (!pattern) return false

  const { rel, abs } = requestForms(url)

  // Strip query string from each target when the pattern has no query — lets /api/users
  // match /api/users?page=1 without requiring the user to account for params.
  const strip = (s: string) => (pattern.includes('?') ? s : s.split('?')[0])
  const targets = [strip(rel), strip(abs)]

  switch (matchType) {
    case 'exact':
      return targets.some((t) => t === pattern)
    case 'wildcard': {
      const regex = new RegExp(
        '^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$',
      )
      return targets.some((t) => regex.test(t))
    }
    case 'startsWith':
      return targets.some((t) => t.startsWith(pattern))
    case 'endsWith':
      return targets.some((t) => t.endsWith(pattern))
  }
}

export function findMatch(method: string, url: string, rules: Rule[]): Rule | null {
  for (const rule of rules) {
    if (!rule.on) continue
    if (rule.method.toLowerCase() !== method.toLowerCase()) continue
    if (matchesUrl(rule.url, rule.match, url)) return rule
  }
  return null
}
