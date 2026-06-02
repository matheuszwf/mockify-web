import { describe, expect, it } from 'vitest'
import { createRule } from './types'
import type { Rule } from './types'
import { findMatch, matchesUrl } from './match'

describe('matchesUrl — exact', () => {
  it('matches identical URL', () => {
    expect(matchesUrl('https://api.example.com/v1/users', 'exact', 'https://api.example.com/v1/users')).toBe(true)
  })

  it('does not match a different URL', () => {
    expect(matchesUrl('https://api.example.com/v1/users', 'exact', 'https://api.example.com/v1/posts')).toBe(false)
  })
})

describe('matchesUrl — wildcard', () => {
  it('* matches any characters including /', () => {
    expect(matchesUrl('/api/v2/sessions/*', 'wildcard', 'https://example.com/api/v2/sessions/abc123')).toBe(true)
  })

  it('no * behaves like exact', () => {
    expect(matchesUrl('/api/v2/users', 'wildcard', 'https://example.com/api/v2/users')).toBe(true)
    expect(matchesUrl('/api/v2/users', 'wildcard', 'https://example.com/api/v2/posts')).toBe(false)
  })

  it('* can match multiple path segments', () => {
    expect(matchesUrl('/api/*', 'wildcard', 'https://example.com/api/v2/users/me')).toBe(true)
  })
})

describe('matchesUrl — startsWith', () => {
  it('matches URL starting with pattern', () => {
    expect(matchesUrl('/api/v2/', 'startsWith', 'https://example.com/api/v2/users')).toBe(true)
  })

  it('does not match when URL does not start with pattern', () => {
    expect(matchesUrl('/api/v2/', 'startsWith', 'https://example.com/api/v1/users')).toBe(false)
  })
})

describe('matchesUrl — endsWith', () => {
  it('matches URL ending with pattern', () => {
    expect(matchesUrl('.json', 'endsWith', 'https://cdn.example.com/data/config.json')).toBe(true)
  })

  it('does not match when URL does not end with pattern', () => {
    expect(matchesUrl('.json', 'endsWith', 'https://cdn.example.com/data/config.xml')).toBe(false)
  })
})

describe('matchesUrl — relative path normalization', () => {
  it('strips origin when pattern starts with /', () => {
    expect(matchesUrl('/api/v2/users/me', 'exact', 'https://any-origin.com/api/v2/users/me')).toBe(true)
  })

  it('includes query string in pathname+search match', () => {
    expect(matchesUrl('/api/users?active=true', 'exact', 'https://example.com/api/users?active=true')).toBe(true)
    expect(matchesUrl('/api/users?active=true', 'exact', 'https://example.com/api/users?active=false')).toBe(false)
  })

  it('does not strip origin for patterns without leading /', () => {
    expect(matchesUrl('https://api.example.com/users', 'exact', 'https://api.example.com/users')).toBe(true)
  })
})

describe('matchesUrl — query string stripping', () => {
  it('exact: pattern without ? matches request that has query string', () => {
    expect(matchesUrl('/api/users', 'exact', 'https://example.com/api/users?page=1&limit=20')).toBe(true)
  })

  it('exact: pattern without ? does not match different path even with query', () => {
    expect(matchesUrl('/api/users', 'exact', 'https://example.com/api/posts?page=1')).toBe(false)
  })

  it('wildcard: pattern without ? matches request that has query string', () => {
    expect(matchesUrl('/api/users/*', 'wildcard', 'https://example.com/api/users/123?foo=bar')).toBe(true)
  })

  it('wildcard: no-* pattern matches request that has query string', () => {
    expect(matchesUrl('/api/users', 'wildcard', 'https://example.com/api/users?foo=bar')).toBe(true)
  })

  it('startsWith: pattern without ? matches request that has query string', () => {
    expect(matchesUrl('/api/', 'startsWith', 'https://example.com/api/users?foo=bar')).toBe(true)
  })

  it('endsWith: pattern without ? matches request that has query string', () => {
    expect(matchesUrl('.json', 'endsWith', 'https://example.com/data/file.json?v=2')).toBe(true)
  })

  it('exact: pattern WITH ? still requires exact query match', () => {
    expect(matchesUrl('/api/users?page=1', 'exact', 'https://example.com/api/users?page=1')).toBe(true)
    expect(matchesUrl('/api/users?page=1', 'exact', 'https://example.com/api/users?page=2')).toBe(false)
  })

  it('exact: full URL pattern without ? matches request with query string', () => {
    expect(matchesUrl('https://api.example.com/users', 'exact', 'https://api.example.com/users?foo=bar')).toBe(true)
  })
})

describe('matchesUrl — full-URL pattern vs relative request (bug fix)', () => {
  // A page doing fetch('/path') makes the patch see a RELATIVE url string. A full-URL pattern
  // must still match by resolving the request against the page origin.
  const origin = location.origin

  it('exact full-URL pattern matches a relative request on the same origin', () => {
    expect(matchesUrl(`${origin}/api/v2/users/me`, 'exact', '/api/v2/users/me')).toBe(true)
  })

  it('startsWith full-URL prefix matches a relative request', () => {
    expect(matchesUrl(`${origin}/api/v2/`, 'startsWith', '/api/v2/users/me')).toBe(true)
  })

  it('wildcard full-URL pattern matches a relative request', () => {
    expect(matchesUrl(`${origin}/api/v2/*`, 'wildcard', '/api/v2/users/me')).toBe(true)
  })

  it('relative path pattern still matches a relative request', () => {
    expect(matchesUrl('/api/v2/users/me', 'exact', '/api/v2/users/me')).toBe(true)
  })

  it('exact full-URL pattern for a different origin does NOT match', () => {
    expect(matchesUrl('http://other.example:9999/api/v2/users/me', 'exact', '/api/v2/users/me')).toBe(
      false,
    )
  })
})

describe('matchesUrl — empty pattern', () => {
  it('returns false for empty pattern regardless of match type', () => {
    expect(matchesUrl('', 'exact', 'https://example.com/api')).toBe(false)
    expect(matchesUrl('', 'wildcard', 'https://example.com/api')).toBe(false)
    expect(matchesUrl('', 'startsWith', 'https://example.com/api')).toBe(false)
    expect(matchesUrl('', 'endsWith', 'https://example.com/api')).toBe(false)
  })
})

describe('findMatch', () => {
  function rule(overrides: Partial<Rule> = {}): Rule {
    return { ...createRule('test'), url: '/api/users', match: 'exact', method: 'GET', on: true, ...overrides }
  }

  it('returns null for empty rules array', () => {
    expect(findMatch('GET', 'https://example.com/api/users', [])).toBeNull()
  })

  it('returns null when no rule matches', () => {
    expect(findMatch('GET', 'https://example.com/api/posts', [rule()])).toBeNull()
  })

  it('returns the first matching rule (first-match-wins)', () => {
    const r1 = rule({ id: 'r1', url: '/api/users' })
    const r2 = rule({ id: 'r2', url: '/api/users' })
    expect(findMatch('GET', 'https://example.com/api/users', [r1, r2])).toBe(r1)
  })

  it('skips disabled rules', () => {
    const disabled = rule({ id: 'r1', on: false })
    const enabled = rule({ id: 'r2', on: true })
    expect(findMatch('GET', 'https://example.com/api/users', [disabled, enabled])).toBe(enabled)
  })

  it('returns null when all rules are disabled', () => {
    expect(findMatch('GET', 'https://example.com/api/users', [rule({ on: false })])).toBeNull()
  })

  it('performs case-insensitive method comparison', () => {
    const r = rule({ method: 'GET' })
    expect(findMatch('get', 'https://example.com/api/users', [r])).toBe(r)
    expect(findMatch('GET', 'https://example.com/api/users', [r])).toBe(r)
  })
})
