import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  MATCH_PLACEHOLDER,
  createRule,
  type MatchType,
  type Settings,
} from './types'

describe('createRule', () => {
  it('returns a rule with the documented defaults', () => {
    const rule = createRule('r9')
    expect(rule.id).toBe('r9')
    expect(rule.name).toBe('New route')
    expect(rule.method).toBe('GET')
    expect(rule.match).toBe('wildcard')
    expect(rule.on).toBe(true)
    expect(rule.hits).toBe(0)
  })

  it('defaults to response mock on and request rewrite off', () => {
    const rule = createRule('r9')
    expect(rule.resOn).toBe(true)
    expect(rule.status).toBe(200)
    expect(rule.reqOn).toBe(false)
    expect(rule.reqHeadersOn).toBe(false)
  })

  it('uses the id it is given', () => {
    expect(createRule('abc').id).toBe('abc')
  })
})

describe('MATCH_PLACEHOLDER', () => {
  it('has a placeholder for every match type', () => {
    const types: MatchType[] = ['exact', 'wildcard', 'startsWith', 'endsWith']
    for (const t of types) {
      expect(MATCH_PLACEHOLDER[t]).toBeTruthy()
    }
  })
})

describe('DEFAULT_SETTINGS', () => {
  it('exposes all 7 settings with correct defaults', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      intercepting: true,
      logNetwork: true,
      countBadge: true,
      persistLog: false,
      feedCap: 200,
      enabledOrigins: [],
      heroDismissed: false,
    })
    expect(Object.keys(DEFAULT_SETTINGS).sort()).toEqual<(keyof Settings)[]>([
      'countBadge',
      'enabledOrigins',
      'feedCap',
      'heroDismissed',
      'intercepting',
      'logNetwork',
      'persistLog',
    ])
  })
})
