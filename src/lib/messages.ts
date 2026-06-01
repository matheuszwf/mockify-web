import type { NetworkEvent, Rule, Settings } from './types'

export interface MockifyEvent {
  url: string
  method: string
  status: number
  ms: number
  mock: boolean
  ruleId?: string
}

export type MockifyWindowMessage =
  | { source: 'mockify-bridge'; type: 'MOCKIFY_UPDATE'; rules: Rule[]; settings: Settings; active: boolean }
  | { source: 'mockify-main'; type: 'MOCKIFY_EVENT'; event: MockifyEvent }

/** bridge → background: raw event before enrichment */
export type MockifyRuntimeMessage = { type: 'NETWORK_EVENT'; event: MockifyEvent }

/** background → panel pages: enriched event for the Live Network feed */
export type MockifyFeedMessage = { type: 'FEED_EVENT'; event: NetworkEvent }
