/**
 * Mockify Web — domain types.
 * Single source of truth for all domain types and `createRule`; do not redeclare
 * these shapes elsewhere.
 */

/** HTTP verb the rule applies to. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * How `url` is compared against an outgoing request URL.
 * - exact      → the request URL must equal `url`
 * - wildcard   → `url` may contain `*` segments (e.g. /api/v2/sessions/*)
 * - startsWith → the request URL must start with `url`
 * - endsWith   → the request URL must end with `url`
 */
export type MatchType = 'exact' | 'wildcard' | 'startsWith' | 'endsWith'

/**
 * How injected headers / body combine with the originals.
 * - replace → swap the whole set with the values defined here
 * - merge   → keys defined here override; everything else is kept
 */
export type CombineMode = 'replace' | 'merge'

/** A single editable header as a [key, value] tuple. */
export type HeaderRow = [key: string, value: string]

export interface Rule {
  // ---- identity & matching --------------------------------------------------
  id: string
  name: string
  method: HttpMethod
  url: string
  match: MatchType
  on: boolean
  hits: number

  // ---- response mock --------------------------------------------------------
  resOn: boolean
  resHeadersOn: boolean
  status: number
  delay: number
  contentType: string
  body: string
  resHeadersMode?: CombineMode
  headers: HeaderRow[]

  // ---- request rewrite ------------------------------------------------------
  reqOn: boolean
  reqHeadersOn: boolean
  reqContentType: string
  reqBodyMode: CombineMode
  reqBody: string
  reqHeadersMode?: CombineMode
  reqHeaders: HeaderRow[]
}

/** A single row in the Live network feed (emitted in Phase 3, shown in Phase 4). */
export interface NetworkEvent {
  id: string
  t: string
  m: HttpMethod
  s: number
  ms: number | null
  url: string
  mock: boolean
  ruleId?: string
  tabId?: number
  tabUrl?: string
}

/**
 * Extension-wide settings persisted in `chrome.storage.local`.
 * This interface is the source of truth for what is persisted.
 */
export interface Settings {
  /** Global mock on/off — same source of truth as the header "Intercepting" toggle. */
  intercepting: boolean
  /** Master switch for recording traffic into the Live Network feed. */
  logNetwork: boolean
  /** Show the running intercept count on the toolbar icon. */
  countBadge: boolean
  /** Persist feed events to storage so they survive page reloads. */
  persistLog: boolean
  /** Maximum number of events kept in the feed buffer (50–500). */
  feedCap: number
  /** Origins (scheme+host+port) where interception is active. Empty = intercept nothing. */
  enabledOrigins: string[]
  /** Hides the Rules screen hero banner once the user dismisses it. */
  heroDismissed: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  intercepting: true,
  logNetwork: true,
  countBadge: true,
  persistLog: false,
  feedCap: 200,
  enabledOrigins: [],
  heroDismissed: false,
}

/** Placeholder hints for the URL field, keyed by match type. */
export const MATCH_PLACEHOLDER: Record<MatchType, string> = {
  exact: '/api/v2/users/me',
  wildcard: '/api/v2/sessions/*',
  startsWith: '/api/v2/',
  endsWith: '.json',
}

/** Builds a fresh rule with sensible defaults. */
export function createRule(id: string): Rule {
  return {
    id,
    name: 'New route',
    method: 'GET',
    url: '/api/v2/new-endpoint',
    match: 'wildcard',
    on: true,
    hits: 0,

    resOn: true,
    resHeadersOn: true,
    status: 200,
    delay: 0,
    contentType: 'application/json',
    body: '{\n  "ok": true\n}',
    resHeadersMode: 'replace',
    headers: [['content-type', 'application/json']],

    reqOn: false,
    reqHeadersOn: false,
    reqContentType: 'application/json',
    reqBodyMode: 'replace',
    reqBody: '',
    reqHeadersMode: 'replace',
    reqHeaders: [],
  }
}
