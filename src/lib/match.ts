import type { MatchType, Rule } from './types'

/** Reduces an absolute URL to pathname + query; returns the input if unparseable. */
function toRelativeTarget(url: string): string {
  try {
    const u = new URL(url)
    return u.pathname + u.search
  } catch {
    return url
  }
}

export function matchesUrl(pattern: string, matchType: MatchType, url: string): boolean {
  if (!pattern) return false

  const rawTarget = pattern.startsWith('/') ? toRelativeTarget(url) : url

  // Strip query string from target when pattern has no query — lets /api/users
  // match /api/users?page=1 without requiring the user to account for params.
  const target = pattern.includes('?') ? rawTarget : rawTarget.split('?')[0]

  switch (matchType) {
    case 'exact':
      return target === pattern
    case 'wildcard': {
      const regex = new RegExp(
        '^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$',
      )
      return regex.test(target)
    }
    case 'startsWith':
      return target.startsWith(pattern)
    case 'endsWith':
      return target.endsWith(pattern)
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
