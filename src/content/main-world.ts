import { findMatch } from '@/lib/match'
import { buildMockResponse, injectResponseHeaders, rewriteRequest } from '@/lib/intercept-core'
import type { MockifyEvent, MockifyWindowMessage } from '@/lib/messages'
import type { Rule } from '@/lib/types'

let rules: Rule[] = []
let intercepting = true

const origFetch = window.fetch
const OrigXHR = window.XMLHttpRequest

export function _setState(r: Rule[], i: boolean): void {
  rules = r
  intercepting = i
}

export function _restore(): void {
  window.fetch = origFetch
  window.XMLHttpRequest = OrigXHR
}

function emitEvent(e: MockifyEvent): void {
  const msg: MockifyWindowMessage = { source: 'mockify-main', type: 'MOCKIFY_EVENT', event: e }
  window.postMessage(msg, '*')
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.data?.source !== 'mockify-bridge') return
  if (event.data?.type !== 'MOCKIFY_UPDATE') return
  const data = event.data as { rules?: Rule[]; settings?: { intercepting?: boolean } }
  rules = data.rules ?? []
  intercepting = data.settings?.intercepting ?? true
})

window.fetch = async function patchedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input)
  const method = (init.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const t0 = performance.now()
  const rule = intercepting ? findMatch(method, url, rules) : null

  if (rule) {
    let finalInit = init
    if (rule.reqOn || rule.reqHeadersOn) finalInit = rewriteRequest(init, rule)

    if (rule.resOn) {
      const response = await buildMockResponse(rule)
      const ms = Math.round(performance.now() - t0)
      emitEvent({ url, method, status: response.status, ms, mock: true, ruleId: rule.id })
      return response
    }

    const response = await origFetch(input, finalInit)
    const result = rule.resHeadersOn ? injectResponseHeaders(response, rule) : response
    const ms = Math.round(performance.now() - t0)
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
    // @ts-ignore - spreading unknown args into overloaded super.open
    super.open(method, String(url), ...rest)
  }

  send(body?: Document | XMLHttpRequestBodyInit | null): void {
    const rule = intercepting ? findMatch(this._xhrMethod, this._xhrUrl, rules) : null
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
