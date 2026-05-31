import type { CombineMode, HeaderRow, Rule } from './types'

// ─── deepMerge ────────────────────────────────────────────────────────────────

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

export function deepMerge(target: unknown, source: unknown): unknown {
  if (isPlainObject(target) && isPlainObject(source)) {
    const result: Record<string, unknown> = { ...target }
    for (const [k, v] of Object.entries(source)) {
      result[k] = deepMerge(target[k], v)
    }
    return result
  }
  return source
}

// ─── applyHeaders ─────────────────────────────────────────────────────────────

export function applyHeaders(
  base: HeadersInit | undefined,
  rows: HeaderRow[],
  mode: CombineMode,
): Headers {
  const result = mode === 'merge' && base ? new Headers(base) : new Headers()
  for (const [key, value] of rows) {
    if (key) result.set(key, value)
  }
  return result
}

// ─── buildMockResponse ────────────────────────────────────────────────────────

export async function buildMockResponse(rule: Rule): Promise<Response> {
  if (rule.delay > 0) {
    await new Promise<void>((r) => setTimeout(r, rule.delay))
  }

  const headers = rule.resHeadersOn
    ? applyHeaders(undefined, rule.headers, rule.resHeadersMode ?? 'merge')
    : new Headers()

  headers.set('content-type', rule.contentType)
  headers.set('access-control-allow-origin', '*')
  headers.set('access-control-allow-methods', '*')
  headers.set('access-control-allow-headers', '*')

  return new Response(rule.body || null, { status: rule.status, headers })
}

// ─── rewriteRequest ───────────────────────────────────────────────────────────

export function rewriteRequest(init: RequestInit, rule: Rule): RequestInit {
  let body = init.body
  let headers = init.headers

  if (rule.reqOn) {
    if (rule.reqBodyMode === 'replace') {
      body = rule.reqBody
    } else {
      try {
        const origObj = JSON.parse(typeof body === 'string' ? body : '') as unknown
        const ruleObj = JSON.parse(rule.reqBody) as unknown
        body = JSON.stringify(deepMerge(origObj, ruleObj))
      } catch {
        body = rule.reqBody
      }
    }
  }

  if (rule.reqHeadersOn) {
    headers = applyHeaders(
      init.headers as HeadersInit | undefined,
      rule.reqHeaders,
      rule.reqHeadersMode ?? 'merge',
    )
  }

  return { ...init, body, headers }
}

// ─── injectResponseHeaders ────────────────────────────────────────────────────

export function injectResponseHeaders(response: Response, rule: Rule): Response {
  const headers = applyHeaders(response.headers, rule.headers, rule.resHeadersMode ?? 'merge')
  return new Response(response.clone().body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
