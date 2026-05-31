import type { MatchType, Rule } from './types'

export function matchesUrl(pattern: string, matchType: MatchType, url: string): boolean {
  if (!pattern) return false

  const target = pattern.startsWith('/')
    ? (() => {
        try {
          const u = new URL(url)
          return u.pathname + u.search
        } catch {
          return url
        }
      })()
    : url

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
