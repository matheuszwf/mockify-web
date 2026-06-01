import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRule } from '@/lib/types'
import type { Rule } from '@/lib/types'
import type { MockifyWindowMessage } from '@/lib/messages'

/** Save original XHR so we can restore it between describe blocks. */
const savedXHR = window.XMLHttpRequest

type MainWorldModule = typeof import('../main-world')

describe('fetch interceptor', () => {
  let origFetchMock: ReturnType<typeof vi.fn>
  let mod: MainWorldModule

  beforeAll(async () => {
    origFetchMock = vi.fn()
    window.fetch = origFetchMock as typeof fetch
    mod = (await import('@/content/main-world')) as MainWorldModule
  })

  afterAll(() => {
    mod._restore()
    window.XMLHttpRequest = savedXHR
  })

  beforeEach(async () => {
    // drain any queued postMessage tasks left by previous tests
    await new Promise<void>((r) => setTimeout(r, 0))
    vi.mocked(origFetchMock).mockReset()
    mod._setState([], true)
  })

  function matchRule(overrides: Partial<Rule> = {}): Rule {
    return {
      ...createRule('r1'),
      url: '/api/test',
      match: 'exact',
      on: true,
      ...overrides,
    }
  }

  it('calls original fetch when no rule matches', async () => {
    origFetchMock.mockResolvedValueOnce(new Response('ok', { status: 200 }))
    await window.fetch('https://example.com/api/test')
    expect(origFetchMock).toHaveBeenCalled()
  })

  it('emitEvent posts MOCKIFY_EVENT for unmatched fetch (PASS)', async () => {
    origFetchMock.mockResolvedValueOnce(new Response('real', { status: 204 }))
    const posted: MockifyWindowMessage[] = []
    const listener = (e: MessageEvent) => {
      if (e.data?.type === 'MOCKIFY_EVENT') posted.push(e.data as MockifyWindowMessage)
    }
    window.addEventListener('message', listener)
    await window.fetch('https://example.com/api/test')
    await new Promise((r) => setTimeout(r, 0))
    window.removeEventListener('message', listener)
    expect(posted).toHaveLength(1)
    const evt = (posted[0] as Extract<MockifyWindowMessage, { type: 'MOCKIFY_EVENT' }>).event
    expect(evt.mock).toBe(false)
    expect(evt.status).toBe(204)
    expect(evt.ruleId).toBeUndefined()
  })

  it('returns mock response when matching rule has resOn=true', async () => {
    const r = matchRule({ resOn: true, status: 201, body: '{"mocked":true}' })
    mod._setState([r], true)
    const res = await window.fetch('https://example.com/api/test')
    expect(origFetchMock).not.toHaveBeenCalled()
    expect(res.status).toBe(201)
    expect(await res.text()).toBe('{"mocked":true}')
  })

  it('applies delay before returning mock response', async () => {
    vi.useFakeTimers()
    const r = matchRule({ resOn: true, status: 200, delay: 300 })
    mod._setState([r], true)
    const promise = window.fetch('https://example.com/api/test')
    let resolved = false
    void promise.then(() => { resolved = true })
    vi.advanceTimersByTime(299)
    await Promise.resolve()
    expect(resolved).toBe(false)
    vi.advanceTimersByTime(1)
    await promise
    expect(resolved).toBe(true)
    vi.useRealTimers()
  })

  it('rewrites request body before passthrough when reqOn=true', async () => {
    origFetchMock.mockResolvedValueOnce(new Response('ok', { status: 200 }))
    const r = matchRule({ resOn: false, reqOn: true, reqBodyMode: 'replace', reqBody: '{"injected":1}' })
    mod._setState([r], true)
    await window.fetch('https://example.com/api/test', { method: 'GET', body: 'original' })
    const callInit = origFetchMock.mock.calls[0]?.[1] as RequestInit
    expect(callInit.body).toBe('{"injected":1}')
  })

  it('injects headers onto passthrough response when resHeadersOn=true and resOn=false', async () => {
    origFetchMock.mockResolvedValueOnce(
      new Response('data', { status: 200, headers: { 'x-orig': 'yes' } }),
    )
    const r = matchRule({
      resOn: false,
      resHeadersOn: true,
      resHeadersMode: 'merge',
      headers: [['x-injected', 'true']],
    })
    mod._setState([r], true)
    const res = await window.fetch('https://example.com/api/test')
    expect(res.headers.get('x-injected')).toBe('true')
    expect(res.headers.get('x-orig')).toBe('yes')
  })

  it('emitEvent posts MOCKIFY_EVENT with correct fields after mock', async () => {
    const r = matchRule({ resOn: true, status: 200 })
    mod._setState([r], true)
    const posted: MockifyWindowMessage[] = []
    const listener = (e: MessageEvent) => {
      if (e.data?.type === 'MOCKIFY_EVENT') posted.push(e.data as MockifyWindowMessage)
    }
    window.addEventListener('message', listener)
    await window.fetch('https://example.com/api/test')
    await new Promise((r) => setTimeout(r, 0)) // let postMessage dispatch
    window.removeEventListener('message', listener)
    expect(posted).toHaveLength(1)
    const evt = (posted[0] as Extract<MockifyWindowMessage, { type: 'MOCKIFY_EVENT' }>).event
    expect(evt.url).toBe('https://example.com/api/test')
    expect(evt.method).toBe('GET')
    expect(evt.mock).toBe(true)
    expect(evt.ruleId).toBe('r1')
  })

  it('does not intercept when intercepting=false', async () => {
    origFetchMock.mockResolvedValueOnce(new Response('real', { status: 200 }))
    const r = matchRule({ resOn: true, status: 201 })
    mod._setState([r], false) // active=false
    const res = await window.fetch('https://example.com/api/test')
    expect(origFetchMock).toHaveBeenCalled()
    expect(res.status).toBe(200) // real response, not 201
  })

  it('does not intercept when MOCKIFY_UPDATE delivers active: false even with a matching rule', async () => {
    origFetchMock.mockResolvedValueOnce(new Response('real', { status: 200 }))
    const r = matchRule({ resOn: true, status: 201 })
    mod._setState([r], true) // start active
    // Bridge fires an update saying the origin is no longer active
    window.dispatchEvent(new MessageEvent('message', {
      data: { source: 'mockify-bridge', type: 'MOCKIFY_UPDATE', rules: [r], active: false },
    }))
    const res = await window.fetch('https://example.com/api/test')
    expect(origFetchMock).toHaveBeenCalled()
    expect(res.status).toBe(200)
  })

  it('resumes interception when MOCKIFY_UPDATE delivers active: true', async () => {
    const r = matchRule({ resOn: true, status: 201 })
    mod._setState([r], false) // start inactive
    window.dispatchEvent(new MessageEvent('message', {
      data: { source: 'mockify-bridge', type: 'MOCKIFY_UPDATE', rules: [r], active: true },
    }))
    const res = await window.fetch('https://example.com/api/test')
    expect(origFetchMock).not.toHaveBeenCalled()
    expect(res.status).toBe(201)
  })

  // Console log fires only for intercepted (mocked/rewritten) requests — never for plain passthrough.
  describe('console logging', () => {
    interface LogDetail {
      response?: { status: number; body: unknown; contentType: string; delay: number; headers: unknown }
      request?: { body: unknown; headers: unknown }
      responseHeaders?: unknown
    }

    let groupSpy: ReturnType<typeof vi.spyOn>
    let logSpy: ReturnType<typeof vi.spyOn>
    let groupEndSpy: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
      groupSpy = vi.spyOn(console, 'groupCollapsed').mockImplementation(() => {})
      logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      groupEndSpy = vi.spyOn(console, 'groupEnd').mockImplementation(() => {})
    })

    afterEach(() => {
      groupSpy.mockRestore()
      logSpy.mockRestore()
      groupEndSpy.mockRestore()
    })

    /** Pulls the `detail` object passed to the `%cdata%c` console.log line. */
    const detailOf = (): LogDetail | undefined => {
      const call = logSpy.mock.calls.find(
        (c: unknown[]) => typeof c[0] === 'string' && (c[0] as string).includes('%cdata%c'),
      )
      return call?.[3] as LogDetail | undefined
    }

    it('logs a styled group when returning a mock response', async () => {
      mod._setState([matchRule({ resOn: true, status: 200, body: '{"ok":true}' })], true)
      await window.fetch('https://example.com/api/test')
      expect(groupSpy).toHaveBeenCalledTimes(1)
      expect(groupSpy.mock.calls[0][0]).toContain('Mockify')
    })

    it('mock-response detail carries the parsed JSON body', async () => {
      mod._setState([matchRule({ resOn: true, status: 201, body: '{"order":42}' })], true)
      await window.fetch('https://example.com/api/test')
      expect(detailOf()?.response).toMatchObject({ status: 201, body: { order: 42 } })
    })

    it('leaves the body as a string when it is not valid JSON', async () => {
      mod._setState([matchRule({ resOn: true, status: 200, body: 'not json' })], true)
      await window.fetch('https://example.com/api/test')
      expect(detailOf()?.response?.body).toBe('not json')
    })

    it('does NOT log for a pure passthrough (no rule matches)', async () => {
      origFetchMock.mockResolvedValueOnce(new Response('ok', { status: 200 }))
      await window.fetch('https://example.com/api/test')
      expect(groupSpy).not.toHaveBeenCalled()
    })

    it('does NOT log for a matched rule with nothing modified', async () => {
      origFetchMock.mockResolvedValueOnce(new Response('ok', { status: 200 }))
      mod._setState(
        [matchRule({ resOn: false, resHeadersOn: false, reqOn: false, reqHeadersOn: false })],
        true,
      )
      await window.fetch('https://example.com/api/test')
      expect(groupSpy).not.toHaveBeenCalled()
    })

    it('logs request-rewrite detail with parsed body on passthrough', async () => {
      origFetchMock.mockResolvedValueOnce(new Response('ok', { status: 200 }))
      mod._setState(
        [matchRule({ resOn: false, resHeadersOn: false, reqOn: true, reqBodyMode: 'replace', reqBody: '{"injected":1}' })],
        true,
      )
      await window.fetch('https://example.com/api/test', { method: 'GET' })
      expect(detailOf()?.request).toMatchObject({ body: { injected: 1 } })
    })

    it('logs response-headers detail when only headers are injected', async () => {
      origFetchMock.mockResolvedValueOnce(new Response('data', { status: 200 }))
      mod._setState(
        [matchRule({ resOn: false, resHeadersOn: true, headers: [['x-injected', 'true']] })],
        true,
      )
      await window.fetch('https://example.com/api/test')
      expect(detailOf()?.responseHeaders).toEqual([['x-injected', 'true']])
    })
  })
})

describe('XHR interceptor', () => {
  let xhrSendSpy: ReturnType<typeof vi.spyOn>
  let mod: MainWorldModule

  beforeAll(async () => {
    // Spy on original XHR send before import (MockXHR.super.send calls it)
    xhrSendSpy = vi
      .spyOn(window.XMLHttpRequest.prototype, 'send')
      .mockImplementation(() => {})
    vi.resetModules()
    // Use a no-op fetch for this describe block
    window.fetch = vi.fn() as unknown as typeof fetch
    mod = (await import('@/content/main-world')) as MainWorldModule
  })

  afterAll(() => {
    mod._restore()
    vi.restoreAllMocks()
    window.XMLHttpRequest = savedXHR
  })

  beforeEach(() => {
    xhrSendSpy.mockClear()
    mod._setState([], true)
  })

  function matchRule(overrides: Partial<Rule> = {}): Rule {
    return {
      ...createRule('r2'),
      url: '/api/xhr',
      match: 'exact',
      on: true,
      ...overrides,
    }
  }

  it('XHR mock: dispatches load event with correct status and responseText', async () => {
    vi.useFakeTimers()
    const r = matchRule({ resOn: true, status: 200, body: '{"xhrMock":true}', delay: 0 })
    mod._setState([r], true)

    const xhr = new window.XMLHttpRequest()
    const loadPromise = new Promise<void>((resolve) => {
      xhr.addEventListener('load', () => resolve())
    })
    xhr.open('GET', 'https://example.com/api/xhr')
    xhr.send()
    vi.runAllTimers()
    await loadPromise
    expect(xhr.status).toBe(200)
    expect(xhr.responseText).toBe('{"xhrMock":true}')
    vi.useRealTimers()
  })

  it('XHR passthrough: calls original send when no rule matches', () => {
    mod._setState([], true)
    const xhr = new window.XMLHttpRequest()
    xhr.open('GET', 'https://example.com/no-match')
    xhr.send()
    expect(xhrSendSpy).toHaveBeenCalled()
  })

  it('emitEvent posts MOCKIFY_EVENT for unmatched XHR (PASS)', () => {
    mod._setState([], true)
    const postSpy = vi.spyOn(window, 'postMessage')

    const xhr = new window.XMLHttpRequest()
    xhr.open('GET', 'https://example.com/no-match')
    xhr.send()
    xhr.dispatchEvent(new ProgressEvent('loadend'))

    const events = postSpy.mock.calls
      .map(([msg]) => msg as MockifyWindowMessage)
      .filter((m) => m.type === 'MOCKIFY_EVENT')
    expect(events).toHaveLength(1)
    const evt = (events[0] as Extract<MockifyWindowMessage, { type: 'MOCKIFY_EVENT' }>).event
    expect(evt.mock).toBe(false)
    expect(evt.url).toBe('https://example.com/no-match')
    expect(evt.ruleId).toBeUndefined()
    postSpy.mockRestore()
  })

  it('no XHR interception when intercepting=false', () => {
    const r = matchRule({ resOn: true })
    mod._setState([r], false) // intercepting off
    const xhr = new window.XMLHttpRequest()
    xhr.open('GET', 'https://example.com/api/xhr')
    xhr.send()
    expect(xhrSendSpy).toHaveBeenCalled() // super.send reached
  })
})
