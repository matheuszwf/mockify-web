import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { setRules, setSettings } from '@/lib/storage'
import { DEFAULT_SETTINGS, createRule } from '@/lib/types'
import type { MockifyWindowMessage } from '@/lib/messages'

const TEST_RULE = createRule('r1')

/** Waits for all pending microtasks and one macrotask turn (for postMessage). */
const flush = () => new Promise<void>((r) => setTimeout(r, 0))

type BridgeModule = typeof import('../bridge')

let module: BridgeModule

beforeEach(async () => {
  resetChromeMock()
  vi.resetModules()
  module = (await import('@/content/bridge')) as BridgeModule
  await flush()
})

afterEach(() => {
  module.__teardown()
})

describe('initial push', () => {
  it('calls chrome.storage.local.get on import (triggers pushUpdate immediately)', () => {
    expect(chrome.storage.local.get).toHaveBeenCalled()
  })

  it('pushes rules immediately without waiting for DOMContentLoaded', async () => {
    // readyState in jsdom is 'complete', but the important invariant is that
    // storage.local.get is called synchronously on module load (not deferred).
    const getCalls = vi.mocked(chrome.storage.local.get).mock.calls.length
    expect(getCalls).toBeGreaterThan(0)
  })

  it('posts MOCKIFY_UPDATE with current rules and settings', async () => {
    resetChromeMock()
    await setRules([TEST_RULE])
    await setSettings({ ...DEFAULT_SETTINGS, intercepting: false })

    const received: MockifyWindowMessage[] = []
    window.addEventListener('message', (e: MessageEvent) => {
      if (e.data?.source === 'mockify-bridge') received.push(e.data as MockifyWindowMessage)
    })

    await module._pushUpdate()
    await flush()

    expect(received).toHaveLength(1)
    expect(received[0]).toMatchObject({
      source: 'mockify-bridge',
      type: 'MOCKIFY_UPDATE',
      rules: [TEST_RULE],
      settings: expect.objectContaining({ intercepting: false }),
    })
  })
})

describe('storage change re-push', () => {
  it('calls storage.get again when rules change in storage', async () => {
    const callsBefore = vi.mocked(chrome.storage.local.get).mock.calls.length
    await setRules([])
    await flush()
    expect(vi.mocked(chrome.storage.local.get).mock.calls.length).toBeGreaterThan(callsBefore)
  })

  it('calls storage.get again when settings change in storage', async () => {
    const callsBefore = vi.mocked(chrome.storage.local.get).mock.calls.length
    await setSettings({ intercepting: false })
    await flush()
    expect(vi.mocked(chrome.storage.local.get).mock.calls.length).toBeGreaterThan(callsBefore)
  })
})

describe('MOCKIFY_EVENT relay', () => {
  const mockifyEvent = {
    url: 'https://example.com/api',
    method: 'GET',
    status: 200,
    ms: 42,
    mock: true,
    ruleId: 'r1',
  }

  it('relays MOCKIFY_EVENT from window to chrome.runtime.sendMessage as NETWORK_EVENT', () => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { source: 'mockify-main', type: 'MOCKIFY_EVENT', event: mockifyEvent },
      }),
    )
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: 'NETWORK_EVENT',
      event: mockifyEvent,
    })
  })

  it('does not relay messages from other sources', () => {
    vi.mocked(chrome.runtime.sendMessage).mockClear()
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { source: 'other-extension', type: 'MOCKIFY_EVENT', event: mockifyEvent },
      }),
    )
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
  })

  it('does not relay messages with wrong type', () => {
    vi.mocked(chrome.runtime.sendMessage).mockClear()
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { source: 'mockify-main', type: 'SOME_OTHER_TYPE', event: mockifyEvent },
      }),
    )
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
  })
})

// jsdom sets window.location.origin to 'http://localhost'
const CURRENT_ORIGIN = 'http://localhost'

describe('computeActive', () => {
  it('returns false when enabledOrigins is empty', () => {
    expect(module._computeActive({ ...DEFAULT_SETTINGS, enabledOrigins: [] })).toBe(false)
  })

  it('returns false when current origin is not in enabledOrigins', () => {
    expect(module._computeActive({ ...DEFAULT_SETTINGS, enabledOrigins: ['https://other.dev'] })).toBe(false)
  })

  it('returns true when current origin is in enabledOrigins and intercepting is true', () => {
    expect(module._computeActive({ ...DEFAULT_SETTINGS, enabledOrigins: [CURRENT_ORIGIN] })).toBe(true)
  })

  it('returns false when intercepting is false even if origin is enabled', () => {
    expect(module._computeActive({ ...DEFAULT_SETTINGS, intercepting: false, enabledOrigins: [CURRENT_ORIGIN] })).toBe(false)
  })
})

describe('MOCKIFY_UPDATE active field', () => {
  it('includes active: false when enabledOrigins is empty', async () => {
    const received: MockifyWindowMessage[] = []
    window.addEventListener('message', (e: MessageEvent) => {
      if (e.data?.source === 'mockify-bridge') received.push(e.data as MockifyWindowMessage)
    })
    await module._pushUpdate()
    await flush()
    const msg = received[received.length - 1] as Extract<MockifyWindowMessage, { type: 'MOCKIFY_UPDATE' }>
    expect(msg.active).toBe(false)
  })

  it('includes active: true when current origin is enabled', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, enabledOrigins: [CURRENT_ORIGIN] })
    const received: MockifyWindowMessage[] = []
    window.addEventListener('message', (e: MessageEvent) => {
      if (e.data?.source === 'mockify-bridge') received.push(e.data as MockifyWindowMessage)
    })
    await module._pushUpdate()
    await flush()
    const msg = received[received.length - 1] as Extract<MockifyWindowMessage, { type: 'MOCKIFY_UPDATE' }>
    expect(msg.active).toBe(true)
  })

  it('includes active: false when origin is enabled but intercepting is off', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, intercepting: false, enabledOrigins: [CURRENT_ORIGIN] })
    const received: MockifyWindowMessage[] = []
    window.addEventListener('message', (e: MessageEvent) => {
      if (e.data?.source === 'mockify-bridge') received.push(e.data as MockifyWindowMessage)
    })
    await module._pushUpdate()
    await flush()
    const msg = received[received.length - 1] as Extract<MockifyWindowMessage, { type: 'MOCKIFY_UPDATE' }>
    expect(msg.active).toBe(false)
  })
})
