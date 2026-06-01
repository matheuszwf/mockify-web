import { renderHook, act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { useNetworkFeed } from '@/hooks/use-network-feed'
import type { NetworkEvent } from '@/lib/types'

const DEFAULT_CAP = 200

type MessageListener = (msg: unknown) => void

let onMessageListener: MessageListener

beforeEach(() => {
  vi.clearAllMocks()
  resetChromeMock()
  vi.mocked(chrome.runtime.onMessage.addListener).mockImplementation((fn) => {
    onMessageListener = fn as MessageListener
  })
})

function makeEvent(overrides: Partial<NetworkEvent> = {}): NetworkEvent {
  return {
    id: crypto.randomUUID(),
    t: '12:00:00',
    m: 'GET',
    s: 200,
    ms: 10,
    url: 'https://example.com/api',
    mock: true,
    ruleId: 'r1',
    ...overrides,
  }
}

function fire(event: NetworkEvent): void {
  act(() => {
    onMessageListener({ type: 'FEED_EVENT', event })
  })
}

describe('useNetworkFeed', () => {
  it('adds event to buffer when logNetwork=true', () => {
    const { result } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))
    const ev = makeEvent()
    fire(ev)
    expect(result.current.events).toHaveLength(1)
    expect(result.current.events[0]).toEqual(ev)
  })

  it('does NOT add event when logNetwork=false', () => {
    const { result } = renderHook(() => useNetworkFeed(false, false, DEFAULT_CAP))
    fire(makeEvent())
    expect(result.current.events).toHaveLength(0)
  })

  it('prepends events so the buffer is newest-first', () => {
    const { result } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))
    const ev1 = makeEvent({ url: 'https://example.com/first' })
    const ev2 = makeEvent({ url: 'https://example.com/second' })
    fire(ev1)
    fire(ev2)
    expect(result.current.events[0].url).toBe('https://example.com/second')
    expect(result.current.events[1].url).toBe('https://example.com/first')
  })

  it('caps buffer at feedCap — event beyond cap drops the oldest', () => {
    const cap = 10
    const { result } = renderHook(() => useNetworkFeed(true, false, cap))
    act(() => {
      for (let i = 0; i <= cap; i++) {
        onMessageListener({ type: 'FEED_EVENT', event: makeEvent({ id: `e${i}` }) })
      }
    })
    expect(result.current.events).toHaveLength(cap)
    expect(result.current.events[0].id).toBe(`e${cap}`)
  })

  it('clear() resets events to []', () => {
    const { result } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))
    fire(makeEvent())
    act(() => { result.current.clear() })
    expect(result.current.events).toHaveLength(0)
  })

  it('shown equals events when mockedOnly=false', () => {
    const { result } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))
    fire(makeEvent({ mock: true }))
    fire(makeEvent({ mock: false }))
    expect(result.current.shown).toEqual(result.current.events)
  })

  it('shown contains only mocked events when mockedOnly=true', () => {
    const { result } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))
    fire(makeEvent({ mock: true }))
    fire(makeEvent({ mock: false }))
    act(() => { result.current.setMockedOnly(true) })
    expect(result.current.shown).toHaveLength(1)
    expect(result.current.shown[0].mock).toBe(true)
  })

  it('removes onMessage listener on unmount', () => {
    const { unmount } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))
    unmount()
    expect(chrome.runtime.onMessage.removeListener).toHaveBeenCalled()
  })

  it('captures events after logNetwork switches false→true; prior (empty) buffer preserved', () => {
    const { result, rerender } = renderHook(
      ({ logNetwork }: { logNetwork: boolean }) => useNetworkFeed(logNetwork, false, DEFAULT_CAP),
      { initialProps: { logNetwork: false } },
    )
    fire(makeEvent({ url: 'https://example.com/before' }))
    expect(result.current.events).toHaveLength(0)

    rerender({ logNetwork: true })
    fire(makeEvent({ url: 'https://example.com/after' }))
    expect(result.current.events).toHaveLength(1)
    expect(result.current.events[0].url).toBe('https://example.com/after')
  })
})

describe('useNetworkFeed — persistLog', () => {
  it('loads stored events from storage on mount when persistLog=true', async () => {
    const stored = [makeEvent({ id: 'stored-1' }), makeEvent({ id: 'stored-2' })]
    vi.mocked(chrome.storage.local.get).mockResolvedValueOnce({ networkFeed: stored } as never)

    const { result } = renderHook(() => useNetworkFeed(true, true, DEFAULT_CAP))

    await act(async () => { await Promise.resolve() })
    expect(result.current.events).toHaveLength(2)
    expect(result.current.events[0].id).toBe('stored-1')
  })

  it('does NOT load from storage on mount when persistLog=false', async () => {
    const stored = [makeEvent({ id: 'stored-1' })]
    vi.mocked(chrome.storage.local.get).mockResolvedValueOnce({ networkFeed: stored } as never)

    const { result } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))

    await act(async () => { await Promise.resolve() })
    expect(result.current.events).toHaveLength(0)
  })

  it('saves events to storage when persistLog=true and a new event arrives', async () => {
    const { result } = renderHook(() => useNetworkFeed(true, true, DEFAULT_CAP))
    // Wait for the initial load to complete so loadingRef is cleared
    await act(async () => { await Promise.resolve() })

    fire(makeEvent({ id: 'new-ev' }))
    await act(async () => { await Promise.resolve() })

    expect(chrome.storage.local.set).toHaveBeenCalledWith(
      expect.objectContaining({ networkFeed: expect.arrayContaining([expect.objectContaining({ id: 'new-ev' })]) }),
    )
    void result // suppress unused-var lint
  })

  it('does NOT save to storage when persistLog=false', async () => {
    const { result: _ } = renderHook(() => useNetworkFeed(true, false, DEFAULT_CAP))
    fire(makeEvent())

    await act(async () => { await Promise.resolve() })
    expect(chrome.storage.local.set).not.toHaveBeenCalledWith(
      expect.objectContaining({ networkFeed: expect.anything() }),
    )
  })

  it('clear() also wipes storage when persistLog=true', async () => {
    const { result } = renderHook(() => useNetworkFeed(true, true, DEFAULT_CAP))
    // Wait for load to complete so saves are unblocked
    await act(async () => { await Promise.resolve() })

    fire(makeEvent())
    act(() => { result.current.clear() })

    await act(async () => { await Promise.resolve() })
    expect(chrome.storage.local.set).toHaveBeenCalledWith(
      expect.objectContaining({ networkFeed: [] }),
    )
  })

  it('clears storage key when persistLog switches true→false', async () => {
    const { rerender } = renderHook(
      ({ persist }: { persist: boolean }) => useNetworkFeed(true, persist, DEFAULT_CAP),
      { initialProps: { persist: true } },
    )
    vi.mocked(chrome.storage.local.set).mockClear()
    rerender({ persist: false })

    await act(async () => { await Promise.resolve() })
    expect(chrome.storage.local.set).toHaveBeenCalledWith(
      expect.objectContaining({ networkFeed: [] }),
    )
  })
})
