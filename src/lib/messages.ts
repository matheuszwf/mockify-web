import type { Rule, Settings } from './types'

export interface MockifyEvent {
  url: string
  method: string
  status: number
  ms: number
  mock: boolean
  ruleId?: string
}

export type MockifyWindowMessage =
  | { source: 'mockify-bridge'; type: 'MOCKIFY_UPDATE'; rules: Rule[]; settings: Settings }
  | { source: 'mockify-main'; type: 'MOCKIFY_EVENT'; event: MockifyEvent }

export type MockifyRuntimeMessage = { type: 'NETWORK_EVENT'; event: MockifyEvent }
