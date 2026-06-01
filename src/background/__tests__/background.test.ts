import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { getRules, setRules, setSettings } from '@/lib/storage'
import { createRule, DEFAULT_SETTINGS } from '@/lib/types'
import type { MockifyEvent } from '@/lib/messages'

const TEST_RULE = { ...createRule('r1'), hits: 0 }

const DEBOUNCE_MS = 100

type MessageHandler = (
  msg: unknown,
  sender: unknown,
  sendResponse: unknown,
) => Promise<void> | undefined

let messageHandler: MessageHandler

beforeEach(async () => {
  vi.clearAllMocks()
  resetChromeMock()
  vi.resetModules()

  vi.mocked(chrome.runtime.onMessage.addListener).mockImplementation((fn) => {
    messageHandler = fn as MessageHandler
  })

  await import('@/background/index')
})

afterEach(() => {
  vi.useRealTimers()
})

function mockEvent(overrides: Partial<MockifyEvent> = {}): MockifyEvent {
  return {
    url: 'https://example.com/api',
    method: 'GET',
    status: 200,
    ms: 10,
    mock: true,
    ruleId: TEST_RULE.id,
    ...overrides,
  }
}

async function fireMessage(event: MockifyEvent): Promise<void> {
  const result = messageHandler({ type: 'NETWORK_EVENT', event }, {}, vi.fn())
  if (result instanceof Promise) await result
}

// ─── hits flush ───────────────────────────────────────────────────────────────

describe('hits flush', () => {
  it('enqueues a hit increment when event.mock=true and ruleId is set', async () => {
    vi.useFakeTimers()
    await setRules([TEST_RULE])
    await fireMessage(mockEvent({ mock: true, ruleId: TEST_RULE.id }))
    const before = TEST_RULE.hits
    vi.advanceTimersByTime(DEBOUNCE_MS)
    await Promise.resolve()
    const stored = await getRules()
    expect(stored[0].hits).toBeGreaterThan(before)
  })

  it('does NOT enqueue a hit when event.mock=false', async () => {
    vi.useFakeTimers()
    await setRules([TEST_RULE])
    const before = TEST_RULE.hits
    await fireMessage(mockEvent({ mock: false }))
    vi.advanceTimersByTime(DEBOUNCE_MS)
    await Promise.resolve()
    const stored = await getRules()
    expect(stored[0].hits).toBe(before)
  })

  it('batches multiple events and increments hits by accumulated count after flush', async () => {
    vi.useFakeTimers()
    await setRules([TEST_RULE])
    const before = TEST_RULE.hits
    const setCalls = vi.mocked(chrome.storage.local.set).mock.calls.length

    await fireMessage(mockEvent())
    await fireMessage(mockEvent())

    vi.advanceTimersByTime(DEBOUNCE_MS)
    // flush() is async — drain the microtask queue
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    expect(vi.mocked(chrome.storage.local.set).mock.calls.length).toBe(setCalls + 1)
    const stored = await getRules()
    expect(stored[0].hits).toBe(before + 2)
  })
})

// ─── relay ────────────────────────────────────────────────────────────────────

const RELAY_ORIGIN = 'http://localhost:3000'
const RELAY_SENDER = { tab: { id: 7, url: `${RELAY_ORIGIN}/app` } }

async function fireMessageFromTab(event: MockifyEvent): Promise<void> {
  const result = messageHandler({ type: 'NETWORK_EVENT', event }, RELAY_SENDER, vi.fn())
  if (result instanceof Promise) await result
}

describe('relay', () => {
  beforeEach(async () => {
    await setSettings({ enabledOrigins: [RELAY_ORIGIN] })
  })

  it('relays enriched NetworkEvent via sendMessage when logNetwork=true', async () => {
    await fireMessageFromTab(mockEvent({ mock: true, ruleId: 'r1' }))
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'FEED_EVENT',
        event: expect.objectContaining({
          url: 'https://example.com/api',
          mock: true,
          ruleId: 'r1',
        }),
      }),
    )
  })

  it('enriched event includes id and t fields', async () => {
    await fireMessageFromTab(mockEvent())
    const call = vi.mocked(chrome.runtime.sendMessage).mock.calls[0]?.[0] as unknown as {
      event: { id?: string; t?: string }
    }
    expect(typeof call.event.id).toBe('string')
    expect(typeof call.event.t).toBe('string')
  })

  it('enriched event includes tabId and tabUrl when sender has a tab', async () => {
    await fireMessageFromTab(mockEvent())
    const call = vi.mocked(chrome.runtime.sendMessage).mock.calls[0]?.[0] as unknown as {
      event: { tabId?: number; tabUrl?: string }
    }
    expect(call.event.tabId).toBe(7)
    expect(call.event.tabUrl).toBe(RELAY_ORIGIN)
  })

  it('does NOT relay when sender has no tab (origin cannot be verified)', async () => {
    const result = messageHandler({ type: 'NETWORK_EVENT', event: mockEvent() }, {}, vi.fn())
    if (result instanceof Promise) await result
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'FEED_EVENT' }),
    )
  })

  it('does NOT relay when origin is not in enabledOrigins', async () => {
    await setSettings({ enabledOrigins: [] })
    vi.mocked(chrome.runtime.sendMessage).mockClear()
    await fireMessageFromTab(mockEvent())
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'FEED_EVENT' }),
    )
  })

  it('does NOT relay when logNetwork=false', async () => {
    await setSettings({ logNetwork: false, enabledOrigins: [RELAY_ORIGIN] })
    vi.mocked(chrome.runtime.sendMessage).mockClear()
    await fireMessageFromTab(mockEvent())
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
  })
})

// ─── settings cache ───────────────────────────────────────────────────────────

describe('settings cache', () => {
  it('refreshes cache after settings change in storage', async () => {
    await setSettings({ enabledOrigins: [RELAY_ORIGIN] })
    // Start with logNetwork=true, relay fires
    await fireMessageFromTab(mockEvent({ mock: true }))
    expect(chrome.runtime.sendMessage).toHaveBeenCalled()

    // Turn off logNetwork — cache must refresh
    await setSettings({ logNetwork: false })
    vi.mocked(chrome.runtime.sendMessage).mockClear()
    await fireMessageFromTab(mockEvent({ mock: true }))
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
  })
})

// ─── updateTabIcon ────────────────────────────────────────────────────────────

describe('updateTabIcon', () => {
  const BASE_SETTINGS = { ...DEFAULT_SETTINGS, enabledOrigins: [] }
  let mod: typeof import('@/background/index')

  beforeEach(async () => {
    vi.resetModules()
    vi.mocked(chrome.runtime.onMessage.addListener).mockImplementation((fn) => {
      messageHandler = fn as MessageHandler
    })
    mod = await import('@/background/index')
  })

  it('sets green badge background when origin is active', () => {
    vi.mocked(chrome.action.setBadgeBackgroundColor).mockClear()
    mod._updateTabIcon(42, 'http://localhost:3000/', {
      ...BASE_SETTINGS,
      intercepting: true,
      enabledOrigins: ['http://localhost:3000'],
    })
    expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#22c55e', tabId: 42 }),
    )
  })

  it('sets amber badge background when intercepting is off (paused)', () => {
    vi.mocked(chrome.action.setBadgeBackgroundColor).mockClear()
    mod._updateTabIcon(42, 'http://localhost:3000/', {
      ...BASE_SETTINGS,
      intercepting: false,
      enabledOrigins: ['http://localhost:3000'],
    })
    expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#f59e0b', tabId: 42 }),
    )
  })

  it('sets grey badge background when origin is not in enabledOrigins', () => {
    vi.mocked(chrome.action.setBadgeBackgroundColor).mockClear()
    mod._updateTabIcon(42, 'http://localhost:3000/', {
      ...BASE_SETTINGS,
      intercepting: true,
      enabledOrigins: [],
    })
    expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#6b7280', tabId: 42 }),
    )
  })

  it('does not register chrome.action.onClicked (popup replaces it)', () => {
    expect(chrome.action.onClicked.addListener).not.toHaveBeenCalled()
  })
})
