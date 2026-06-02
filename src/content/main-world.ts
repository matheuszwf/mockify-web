import { findMatch } from '@/lib/match'
import { buildMockResponse, injectResponseHeaders, rewriteRequest } from '@/lib/intercept-core'
import type { MockifyEvent, MockifyWindowMessage } from '@/lib/messages'
import type { Rule } from '@/lib/types'

let rules: Rule[] = []
// Starts false — nothing intercepts until the bridge confirms the current
// origin is in the allowlist (see computeActive in bridge.ts, ADR-004).
let active = false

const origFetch = window.fetch
const OrigXHR = window.XMLHttpRequest

export function _setState(r: Rule[], isActive: boolean): void {
  rules = r
  active = isActive
}

export function _restore(): void {
  window.fetch = origFetch
  window.XMLHttpRequest = OrigXHR
}

function emitEvent(e: MockifyEvent): void {
  const msg: MockifyWindowMessage = { source: 'mockify-main', type: 'MOCKIFY_EVENT', event: e }
  window.postMessage(msg, '*')
}

// ─── Console logger ──────────────────────────────────────────────────────────

const METHOD_STYLE: Record<string, string> = {
  GET:    'color:#4ade80',
  POST:   'color:#38bdf8',
  PUT:    'color:#fbbf24',
  PATCH:  'color:#a78bfa',
  DELETE: 'color:#fb7185',
}

function tryParse(v: string): unknown {
  try { return JSON.parse(v) } catch { return v }
}

function responseDetail(rule: Rule): Record<string, unknown> {
  return { status: rule.status, body: tryParse(rule.body), contentType: rule.contentType, delay: rule.delay, headers: rule.headers }
}

function requestDetail(rule: Rule): Record<string, unknown> {
  return { body: tryParse(rule.reqBody), headers: rule.reqHeaders }
}

function logIntercept(
  method: string,
  url: string,
  rule: Rule,
  status: number,
  ms: number,
  tags: string[],
  detail: Record<string, unknown>,
): void {
  const mStyle = METHOD_STYLE[method] ?? 'background:#374151;color:#e5e7eb'
  console.groupCollapsed(
    '%c Mockify %c ' + method + ' %c ' + url + ' %c→ ' + status + ' %c(' + ms + 'ms)',
    'background:#14532d;color:#4ade80;font-weight:bold;padding:1px 6px;border-radius:3px',
    mStyle + ';font-weight:bold',
    'color:#d1d5db',
    'color:#6b7280',
    'color:#6b7280',
  )
  console.log('  %crule%c   ' + rule.name, 'color:#4ade80;font-weight:600', 'color:#d1d5db')
  console.log('  %cmode%c   ' + tags.join(' + '), 'color:#4ade80;font-weight:600', 'color:#d1d5db')
  console.log('  %cdata%c  ', 'color:#4ade80;font-weight:600', 'color:#d1d5db', detail)
  console.groupEnd()
}

// ─────────────────────────────────────────────────────────────────────────────

window.addEventListener('message', (event: MessageEvent) => {
  if (event.data?.source !== 'mockify-bridge') return
  if (event.data?.type !== 'MOCKIFY_UPDATE') return
  const data = event.data as { rules?: Rule[]; active?: boolean }
  rules = data.rules ?? []
  active = data.active ?? false
})

window.fetch = async function patchedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input)
  const method = (init.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const t0 = performance.now()
  const rule = active ? findMatch(method, url, rules) : null

  if (rule) {
    let finalInit = init
    const reqModified = rule.reqOn || rule.reqHeadersOn
    if (reqModified) finalInit = rewriteRequest(init, rule)

    if (rule.resOn) {
      const response = await buildMockResponse(rule)
      const ms = Math.round(performance.now() - t0)
      const tags = reqModified ? ['request rewrite', 'mock response'] : ['mock response']
      const detail: Record<string, unknown> = { response: responseDetail(rule) }
      if (reqModified) detail['request'] = requestDetail(rule)
      logIntercept(method, url, rule, response.status, ms, tags, detail)
      emitEvent({ url, method, status: response.status, ms, mock: true, ruleId: rule.id })
      return response
    }

    const response = await origFetch(input, finalInit)
    const result = rule.resHeadersOn ? injectResponseHeaders(response, rule) : response
    const ms = Math.round(performance.now() - t0)

    const tags: string[] = []
    const detail: Record<string, unknown> = {}
    if (reqModified) { tags.push('request rewrite'); detail['request'] = requestDetail(rule) }
    if (rule.resHeadersOn) { tags.push('response headers'); detail['responseHeaders'] = rule.headers }
    if (tags.length > 0) logIntercept(method, url, rule, result.status, ms, tags, detail)

    emitEvent({ url, method, status: result.status, ms, mock: false, ruleId: rule.id })
    return result
  }

  const response = await origFetch(input, init)
  const ms = Math.round(performance.now() - t0)
  emitEvent({ url, method, status: response.status, ms, mock: false })
  return response
}

class MockXHR extends OrigXHR {
  private _xhrMethod = 'GET'
  private _xhrUrl = ''

  open(method: string, url: string | URL, ...rest: unknown[]): void {
    this._xhrMethod = method.toUpperCase()
    this._xhrUrl = String(url)
    // @ts-expect-error - spreading unknown args into overloaded super.open
    super.open(method, String(url), ...rest)
  }

  send(body?: Document | XMLHttpRequestBodyInit | null): void {
    const rule = active ? findMatch(this._xhrMethod, this._xhrUrl, rules) : null
    const t0 = performance.now()

    if (rule?.resOn) {
      setTimeout(() => {
        const ms = Math.round(performance.now() - t0)
        const self = this as unknown as Record<string, unknown>
        Object.defineProperty(self, 'status', { value: rule.status, configurable: true, writable: true })
        Object.defineProperty(self, 'statusText', { value: 'OK', configurable: true, writable: true })
        Object.defineProperty(self, 'responseText', {
          value: rule.body,
          configurable: true,
          writable: true,
        })
        Object.defineProperty(self, 'readyState', { value: 4, configurable: true, writable: true })
        this.dispatchEvent(new Event('readystatechange'))
        this.dispatchEvent(new ProgressEvent('load'))
        this.dispatchEvent(new ProgressEvent('loadend'))
        logIntercept(this._xhrMethod, this._xhrUrl, rule, rule.status, ms, ['mock response'], {
          response: responseDetail(rule),
        })
        emitEvent({
          url: this._xhrUrl,
          method: this._xhrMethod,
          status: rule.status,
          ms,
          mock: true,
          ruleId: rule.id,
        })
      }, rule.delay)
      return
    }

    if (rule && (rule.reqOn || rule.reqHeadersOn)) {
      if (rule.reqHeadersOn) {
        for (const [k, v] of rule.reqHeaders) {
          if (k) super.setRequestHeader(k, v)
        }
      }
      let sendBody: Document | XMLHttpRequestBodyInit | null | undefined = body
      if (rule.reqOn) {
        const rewritten = rewriteRequest({ body: body as string }, rule)
        sendBody = rewritten.body as XMLHttpRequestBodyInit | null
      }
      this.addEventListener('loadend', () => {
        const ms = Math.round(performance.now() - t0)
        logIntercept(this._xhrMethod, this._xhrUrl, rule, this.status, ms, ['request rewrite'], {
          request: requestDetail(rule),
        })
        emitEvent({
          url: this._xhrUrl,
          method: this._xhrMethod,
          status: this.status,
          ms,
          mock: false,
          ruleId: rule.id,
        })
      })
      super.send(sendBody)
      return
    }

    this.addEventListener('loadend', () => {
      const ms = Math.round(performance.now() - t0)
      emitEvent({ url: this._xhrUrl, method: this._xhrMethod, status: this.status, ms, mock: false })
    })
    super.send(body)
  }
}

window.XMLHttpRequest = MockXHR as unknown as typeof XMLHttpRequest
