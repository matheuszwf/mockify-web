import { describe, expect, it, vi, beforeEach } from 'vitest'
import { createRule } from './types'
import type { Rule } from './types'
import { serializeRules, parseRulesFile, downloadRules } from './io'

const rule1: Rule = { ...createRule('r1'), name: 'Test rule', url: '/api/test', hits: 5 }
const rule2: Rule = { ...createRule('r2'), name: 'Another', url: '/api/other' }

describe('serializeRules', () => {
  it('produces valid JSON with required envelope fields', () => {
    const text = serializeRules([rule1])
    const parsed = JSON.parse(text)
    expect(parsed.app).toBe('mockify-web')
    expect(parsed.version).toBe(1)
    expect(typeof parsed.exportedAt).toBe('string')
    expect(Array.isArray(parsed.rules)).toBe(true)
  })

  it('round-trips: serialize then parseRulesFile returns equivalent rules', () => {
    const text = serializeRules([rule1, rule2])
    const result = parseRulesFile(text)
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe('r1')
    expect(result[0].url).toBe('/api/test')
    expect(result[1].id).toBe('r2')
  })
})

describe('parseRulesFile', () => {
  it('accepts a RulesFile envelope (app/version/rules wrapper)', () => {
    const envelope = JSON.stringify({
      app: 'mockify-web',
      version: 1,
      exportedAt: new Date().toISOString(),
      rules: [rule1],
    })
    expect(parseRulesFile(envelope)).toHaveLength(1)
  })

  it('accepts a bare Rule[] JSON', () => {
    const bare = JSON.stringify([rule1, rule2])
    const result = parseRulesFile(bare)
    expect(result).toHaveLength(2)
  })

  it('throws on invalid JSON string', () => {
    expect(() => parseRulesFile('not json')).toThrow('not valid JSON')
  })

  it('throws when parsed JSON has no rules array', () => {
    expect(() => parseRulesFile(JSON.stringify({ foo: 'bar' }))).toThrow(/rules/)
  })

  it('fills missing fields with createRule defaults for partial rule', () => {
    const partial = JSON.stringify([{ id: 'rx', url: '/api/partial' }])
    const [r] = parseRulesFile(partial)
    expect(r.id).toBe('rx')
    expect(r.url).toBe('/api/partial')
    // defaults from createRule
    expect(r.method).toBe('GET')
    expect(r.status).toBe(200)
    expect(r.resOn).toBe(true)
  })

  it('generates a fallback id when rule has no id', () => {
    const noId = JSON.stringify([{ url: '/api/noid' }])
    const [r] = parseRulesFile(noId)
    expect(typeof r.id).toBe('string')
    expect(r.id.length).toBeGreaterThan(0)
  })
})

describe('downloadRules', () => {
  beforeEach(() => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  })

  it('creates an anchor element and triggers a click', () => {
    const clickSpy = vi.fn()
    vi.spyOn(document, 'createElement').mockReturnValueOnce(
      Object.assign(document.createElement('a'), { click: clickSpy }),
    )
    downloadRules([rule1])
    expect(clickSpy).toHaveBeenCalled()
    expect(URL.createObjectURL).toHaveBeenCalled()
    expect(URL.revokeObjectURL).toHaveBeenCalled()
  })
})
