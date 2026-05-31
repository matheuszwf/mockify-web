import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { getRules, setRules, setSettings } from '@/lib/storage'
import { DEFAULT_SETTINGS } from '@/lib/types'
import { RULES_SEED } from '@/lib/seed'
import type { MockifyEvent } from '@/lib/messages'

const DEBOUNCE_MS = 100

type MessageHandler = (
  msg: unknown,
  sender: unknown,
  sendResponse: unknown,
) => Promise<void> | undefined

let messageHandler: MessageHandler
let installedHandler: (() => void) | undefined
let startupHandler: (() => void) | undefined

beforeEach(async () => {
  vi.clearAllMocks()
  resetChromeMock()
  vi.resetModules()

  vi.mocked(chrome.runtime.onMessage.addListener).mockImplementation((fn) => {
    messageHandler = fn as MessageHandler
  })
  vi.mocked(chrome.runtime.onInstalled.addListener).mockImplementation((fn) => {
    installedHandler = fn as () => void
  })
  vi.mocked(chrome.runtime.onStartup.addListener).mockImplementation((fn) => {
    startupHandler = fn as () => void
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
  it('increments rule.hits in storage after debounce', async () => {
    vi.useFakeTimers()
    await setRules(RULES_SEED)
    const before = RULES_SEED[0].hits

    await fireMessage(mockEvent({ mock: true, ruleId: RULES_SEED[0].id }))
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS)

    const stored = await getRules()
    expect(stored[0].hits).toBe(before + 1)
  })

  it('does NOT increment hits when mock=false', async () => {
    vi.useFakeTimers()
    await setRules(RULES_SEED)
    const before = RULES_SEED[0].hits

    await fireMessage(mockEvent({ mock: false }))
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS)

    const stored = await getRules()
    expect(stored[0].hits).toBe(before)
  })

  it('batches multiple events within debounce window into one storage write', async () => {
    vi.useFakeTimers()
    await setRules(RULES_SEED)
    const before = RULES_SEED[0].hits

    const event = mockEvent({ mock: true, ruleId: RULES_SEED[0].id })
    await Promise.all([fireMessage(event), fireMessage(event)])

    vi.mocked(chrome.storage.local.set).mockClear()
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS)

    const setCalls = vi.mocked(chrome.storage.local.set).mock.calls.filter(
      (c) => 'rules' in (c[0] as object),
    )
    expect(setCalls).toHaveLength(1)

    const stored = await getRules()
    expect(stored[0].hits).toBe(before + 2)
  })
})

// ─── badge ────────────────────────────────────────────────────────────────────

describe('badge', () => {
  it('updates badge text when countBadge=true', async () => {
    await fireMessage(mockEvent({ mock: true }))
    expect(chrome.action.setBadgeText).toHaveBeenCalledWith({ text: '1' })
    expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({ color: '#22c55e' })
  })

  it('does NOT update badge when countBadge=false', async () => {
    await setSettings({ countBadge: false })
    vi.mocked(chrome.action.setBadgeText).mockClear()
    await fireMessage(mockEvent({ mock: true }))
    expect(chrome.action.setBadgeText).not.toHaveBeenCalled()
  })
})

// ─── relay ────────────────────────────────────────────────────────────────────

describe('relay', () => {
  it('relays enriched NetworkEvent via sendMessage when logNetwork=true', async () => {
    await fireMessage(mockEvent({ mock: true, ruleId: 'r1' }))
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'NETWORK_EVENT',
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
    await setSettings({ countBadge: false })
    await fireMessage(mockEvent({ mock: true }))
    expect(chrome.action.setBadgeText).not.toHaveBeenCalled()

    // Change setting → invalidates cache
    await setSettings({ countBadge: true })
    vi.mocked(chrome.action.setBadgeText).mockClear()
    await fireMessage(mockEvent({ mock: true }))
    expect(chrome.action.setBadgeText).toHaveBeenCalledWith({ text: expect.any(String) })
  })
})

// ─── badge init ───────────────────────────────────────────────────────────────

describe('badge init', () => {
  it('clears badge on onInstalled when countBadge=false', async () => {
    await setSettings({ countBadge: false })
    vi.mocked(chrome.action.setBadgeText).mockClear()
    await installedHandler?.()
    await Promise.resolve()
    await Promise.resolve()
    expect(chrome.action.setBadgeText).toHaveBeenCalledWith({ text: '' })
  })

  it('clears badge on onStartup when countBadge=false', async () => {
    await setSettings({ countBadge: false })
    vi.mocked(chrome.action.setBadgeText).mockClear()
    await startupHandler?.()
    await Promise.resolve()
    await Promise.resolve()
    expect(chrome.action.setBadgeText).toHaveBeenCalledWith({ text: '' })
  })

  it('does NOT clear badge on init when countBadge=true', async () => {
    expect(DEFAULT_SETTINGS.countBadge).toBe(true)
    vi.mocked(chrome.action.setBadgeText).mockClear()
    installedHandler?.()
    await Promise.resolve()
    await Promise.resolve()
    expect(chrome.action.setBadgeText).not.toHaveBeenCalledWith({ text: '' })
  })
})
