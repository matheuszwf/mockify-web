import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { getRules, setRules, setSettings } from '@/lib/storage'
import { RULES_SEED } from '@/lib/seed'
import type { MockifyEvent } from '@/lib/messages'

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
    ruleId: RULES_SEED[0].id,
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
    await setRules(RULES_SEED)
    await fireMessage(mockEvent({ mock: true, ruleId: RULES_SEED[0].id }))
    const before = RULES_SEED[0].hits
    vi.advanceTimersByTime(DEBOUNCE_MS)
    await Promise.resolve()
    const stored = await getRules()
    expect(stored[0].hits).toBeGreaterThan(before)
  })

  it('does NOT enqueue a hit when event.mock=false', async () => {
    vi.useFakeTimers()
    await setRules(RULES_SEED)
    const before = RULES_SEED[0].hits
    await fireMessage(mockEvent({ mock: false }))
    vi.advanceTimersByTime(DEBOUNCE_MS)
    await Promise.resolve()
    const stored = await getRules()
    expect(stored[0].hits).toBe(before)
  })

  it('batches multiple events and increments hits by accumulated count after flush', async () => {
    vi.useFakeTimers()
    await setRules(RULES_SEED)
    const before = RULES_SEED[0].hits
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

describe('relay', () => {
  it('relays enriched NetworkEvent via sendMessage when logNetwork=true', async () => {
    await fireMessage(mockEvent({ mock: true, ruleId: 'r1' }))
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
    await fireMessage(mockEvent())
    const call = vi.mocked(chrome.runtime.sendMessage).mock.calls[0]?.[0] as unknown as {
      event: { id?: string; t?: string }
    }
    expect(typeof call.event.id).toBe('string')
    expect(typeof call.event.t).toBe('string')
  })

  it('does NOT relay when logNetwork=false', async () => {
    await setSettings({ logNetwork: false })
    vi.mocked(chrome.runtime.sendMessage).mockClear()
    await fireMessage(mockEvent())
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
  })
})

// ─── settings cache ───────────────────────────────────────────────────────────

describe('settings cache', () => {
  it('refreshes cache after settings change in storage', async () => {
    // Start with logNetwork=true, relay fires
    await fireMessage(mockEvent({ mock: true }))
    expect(chrome.runtime.sendMessage).toHaveBeenCalled()

    // Turn off logNetwork — cache must refresh
    await setSettings({ logNetwork: false })
    vi.mocked(chrome.runtime.sendMessage).mockClear()
    await fireMessage(mockEvent({ mock: true }))
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
  })
})
