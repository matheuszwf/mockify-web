import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRule } from './types'
import type { Rule } from './types'
import {
  applyHeaders,
  buildMockResponse,
  deepMerge,
  injectResponseHeaders,
  rewriteRequest,
} from './intercept-core'

function rule(overrides: Partial<Rule> = {}): Rule {
  return { ...createRule('r1'), ...overrides }
}

// ─── deepMerge ────────────────────────────────────────────────────────────────

describe('deepMerge', () => {
  it('merges nested objects: source keys overlay, target-only keys preserved', () => {
    expect(deepMerge({ a: { b: 1, c: 2 } }, { a: { c: 3, d: 4 } })).toEqual({ a: { b: 1, c: 3, d: 4 } })
  })

  it('replaces arrays (not merged)', () => {
    expect(deepMerge({ a: [1, 2] }, { a: [3] })).toEqual({ a: [3] })
  })

  it('source primitive wins over object target', () => {
    expect(deepMerge({ a: { x: 1 } }, { a: 42 })).toEqual({ a: 42 })
  })

  it('source object wins over primitive target', () => {
    expect(deepMerge({ a: 42 }, { a: { x: 1 } })).toEqual({ a: { x: 1 } })
  })

  it('null source replaces target', () => {
    expect(deepMerge({ a: 1 }, null)).toBeNull()
  })

  it('null target is replaced by source object', () => {
    expect(deepMerge(null, { a: 1 })).toEqual({ a: 1 })
  })
})

// ─── applyHeaders ─────────────────────────────────────────────────────────────

describe('applyHeaders', () => {
  it('replace mode: only rule rows present, base headers cleared', () => {
    const base = new Headers({ 'x-original': 'yes', 'content-type': 'text/html' })
    const result = applyHeaders(base, [['x-custom', 'val']], 'replace')
    expect(result.get('x-custom')).toBe('val')
    expect(result.get('x-original')).toBeNull()
    expect(result.get('content-type')).toBeNull()
  })

  it('merge mode: base headers preserved, rule rows overlay on collision', () => {
    const base = new Headers({ 'x-original': 'yes', 'content-type': 'text/html' })
    const result = applyHeaders(base, [['content-type', 'application/json'], ['x-extra', 'added']], 'merge')
    expect(result.get('x-original')).toBe('yes')
    expect(result.get('content-type')).toBe('application/json')
    expect(result.get('x-extra')).toBe('added')
  })

  it('replace mode with undefined base starts empty', () => {
    const result = applyHeaders(undefined, [['x-only', 'row']], 'replace')
    expect(result.get('x-only')).toBe('row')
  })

  it('merge mode with undefined base acts like replace', () => {
    const result = applyHeaders(undefined, [['x-only', 'row']], 'merge')
    expect(result.get('x-only')).toBe('row')
  })
})

// ─── buildMockResponse ────────────────────────────────────────────────────────

describe('buildMockResponse', () => {
  it('status matches rule.status', async () => {
    const r = rule({ status: 404 })
    const res = await buildMockResponse(r)
    expect(res.status).toBe(404)
  })

  it('body matches rule.body', async () => {
    const r = rule({ body: '{"ok":true}' })
    const res = await buildMockResponse(r)
    expect(await res.text()).toBe('{"ok":true}')
  })

  it('empty body produces null body', async () => {
    const r = rule({ body: '' })
    const res = await buildMockResponse(r)
    expect(await res.text()).toBe('')
  })

  it('Content-Type header set to rule.contentType', async () => {
    const r = rule({ contentType: 'text/plain', resHeadersOn: false })
    const res = await buildMockResponse(r)
    expect(res.headers.get('content-type')).toBe('text/plain')
  })

  it('CORS headers always injected', async () => {
    const r = rule({ resHeadersOn: false })
    const res = await buildMockResponse(r)
    expect(res.headers.get('access-control-allow-origin')).toBe('*')
    expect(res.headers.get('access-control-allow-methods')).toBe('*')
    expect(res.headers.get('access-control-allow-headers')).toBe('*')
  })

  it('applies custom headers in replace mode when resHeadersOn=true', async () => {
    const r = rule({
      resHeadersOn: true,
      resHeadersMode: 'replace',
      headers: [['x-custom', 'abc']],
    })
    const res = await buildMockResponse(r)
    expect(res.headers.get('x-custom')).toBe('abc')
  })

  it('applies custom headers in merge mode when resHeadersOn=true', async () => {
    const r = rule({
      resHeadersOn: true,
      resHeadersMode: 'merge',
      headers: [['x-custom', 'abc']],
      contentType: 'application/json',
    })
    const res = await buildMockResponse(r)
    expect(res.headers.get('x-custom')).toBe('abc')
    expect(res.headers.get('content-type')).toBe('application/json')
  })

  it('skips custom headers when resHeadersOn=false', async () => {
    const r = rule({
      resHeadersOn: false,
      headers: [['x-should-not-appear', 'nope']],
    })
    const res = await buildMockResponse(r)
    expect(res.headers.get('x-should-not-appear')).toBeNull()
  })

  describe('delay', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('awaits rule.delay ms before resolving', async () => {
      const r = rule({ delay: 500 })
      const promise = buildMockResponse(r)
      vi.advanceTimersByTime(499)
      let resolved = false
      void promise.then(() => { resolved = true })
      await Promise.resolve()
      expect(resolved).toBe(false)
      vi.advanceTimersByTime(1)
      await promise
      expect(resolved).toBe(true)
    })

    it('skips delay when delay is 0', async () => {
      const r = rule({ delay: 0 })
      const res = await buildMockResponse(r)
      expect(res.status).toBe(r.status)
    })
  })
})

// ─── rewriteRequest ───────────────────────────────────────────────────────────

describe('rewriteRequest', () => {
  it('body replace mode: init.body replaced with rule.reqBody', () => {
    const r = rule({ reqOn: true, reqBodyMode: 'replace', reqBody: '{"replaced":true}' })
    const result = rewriteRequest({ body: '{"original":true}' }, r)
    expect(result.body).toBe('{"replaced":true}')
  })

  it('body merge mode: JSON deep-merged, rule wins on collision', () => {
    const r = rule({
      reqOn: true,
      reqBodyMode: 'merge',
      reqBody: '{"b":2,"c":3}',
    })
    const result = rewriteRequest({ body: '{"a":1,"b":0}' }, r)
    expect(JSON.parse(result.body as string)).toEqual({ a: 1, b: 2, c: 3 })
  })

  it('body merge falls back to replace when original is invalid JSON', () => {
    const r = rule({ reqOn: true, reqBodyMode: 'merge', reqBody: '{"x":1}' })
    const result = rewriteRequest({ body: 'not-json' }, r)
    expect(result.body).toBe('{"x":1}')
  })

  it('body merge falls back to replace when reqBody is invalid JSON', () => {
    const r = rule({ reqOn: true, reqBodyMode: 'merge', reqBody: 'not-json' })
    const result = rewriteRequest({ body: '{"a":1}' }, r)
    expect(result.body).toBe('not-json')
  })

  it('headers replace mode: only rule headers present', () => {
    const r = rule({ reqHeadersOn: true, reqHeadersMode: 'replace', reqHeaders: [['x-new', 'yes']] })
    const result = rewriteRequest({ headers: { 'x-original': 'old' } }, r)
    const h = result.headers as Headers
    expect(h.get('x-new')).toBe('yes')
    expect(h.get('x-original')).toBeNull()
  })

  it('headers merge mode: original headers preserved, rule headers overlay', () => {
    const r = rule({
      reqHeadersOn: true,
      reqHeadersMode: 'merge',
      reqHeaders: [['x-added', 'yes'], ['x-override', 'new']],
    })
    const result = rewriteRequest(
      { headers: new Headers({ 'x-original': 'keep', 'x-override': 'old' }) },
      r,
    )
    const h = result.headers as Headers
    expect(h.get('x-original')).toBe('keep')
    expect(h.get('x-added')).toBe('yes')
    expect(h.get('x-override')).toBe('new')
  })

  it('does not mutate the input init object', () => {
    const r = rule({ reqOn: true, reqBodyMode: 'replace', reqBody: 'new' })
    const init = { body: 'old', headers: { 'x-a': '1' } }
    rewriteRequest(init, r)
    expect(init.body).toBe('old')
  })

  it('skips body rewrite when reqOn=false', () => {
    const r = rule({ reqOn: false, reqBodyMode: 'replace', reqBody: 'should-not-appear' })
    const result = rewriteRequest({ body: 'original' }, r)
    expect(result.body).toBe('original')
  })

  it('skips header rewrite when reqHeadersOn=false', () => {
    const r = rule({ reqHeadersOn: false, reqHeaders: [['x-injected', 'yes']] })
    const init = { headers: new Headers({ 'x-original': 'keep' }) }
    const result = rewriteRequest(init, r)
    expect((result.headers as Headers).get('x-injected')).toBeNull()
  })
})

// ─── injectResponseHeaders ────────────────────────────────────────────────────

describe('injectResponseHeaders', () => {
  it('injects headers in replace mode; original body and status preserved', async () => {
    const original = new Response('body text', {
      status: 201,
      headers: { 'x-orig': 'yes', 'content-type': 'text/html' },
    })
    const r = rule({ resHeadersOn: true, resHeadersMode: 'replace', headers: [['x-injected', 'new']] })
    const result = injectResponseHeaders(original, r)
    expect(result.status).toBe(201)
    expect(result.headers.get('x-injected')).toBe('new')
    expect(result.headers.get('x-orig')).toBeNull()
    expect(await result.text()).toBe('body text')
  })

  it('injects headers in merge mode; original headers not lost', async () => {
    const original = new Response('data', {
      status: 200,
      headers: { 'x-orig': 'keep', 'content-type': 'text/plain' },
    })
    const r = rule({
      resHeadersOn: true,
      resHeadersMode: 'merge',
      headers: [['x-extra', 'added'], ['content-type', 'application/json']],
    })
    const result = injectResponseHeaders(original, r)
    expect(result.headers.get('x-orig')).toBe('keep')
    expect(result.headers.get('x-extra')).toBe('added')
    expect(result.headers.get('content-type')).toBe('application/json')
  })
})
