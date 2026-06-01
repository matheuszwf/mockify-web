import { renderHook, act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { FEED_CAP, useNetworkFeed } from '@/hooks/use-network-feed'
import type { NetworkEvent } from '@/lib/types'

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
    onMessageListener({ type: 'NETWORK_EVENT', event })
  })
}

describe('useNetworkFeed', () => {
  it('adds event to buffer when logNetwork=true', () => {
    const { result } = renderHook(() => useNetworkFeed(true))
    const ev = makeEvent()
    fire(ev)
    expect(result.current.events).toHaveLength(1)
    expect(result.current.events[0]).toEqual(ev)
  })

  it('does NOT add event when logNetwork=false', () => {
    const { result } = renderHook(() => useNetworkFeed(false))
    fire(makeEvent())
    expect(result.current.events).toHaveLength(0)
  })

  it('prepends events so the buffer is newest-first', () => {
    const { result } = renderHook(() => useNetworkFeed(true))
    const ev1 = makeEvent({ url: 'https://example.com/first' })
    const ev2 = makeEvent({ url: 'https://example.com/second' })
    fire(ev1)
    fire(ev2)
    expect(result.current.events[0].url).toBe('https://example.com/second')
    expect(result.current.events[1].url).toBe('https://example.com/first')
  })

  it(`caps buffer at ${FEED_CAP} — 251st event drops the oldest`, () => {
    const { result } = renderHook(() => useNetworkFeed(true))
    act(() => {
      for (let i = 0; i <= FEED_CAP; i++) {
        onMessageListener({ type: 'NETWORK_EVENT', event: makeEvent({ id: `e${i}` }) })
      }
    })
    expect(result.current.events).toHaveLength(FEED_CAP)
    // oldest (e0) was dropped — newest (e250) is first
    expect(result.current.events[0].id).toBe(`e${FEED_CAP}`)
  })

  it('clear() resets events to []', () => {
    const { result } = renderHook(() => useNetworkFeed(true))
    fire(makeEvent())
    act(() => { result.current.clear() })
    expect(result.current.events).toHaveLength(0)
  })

  it('shown equals events when mockedOnly=false', () => {
    const { result } = renderHook(() => useNetworkFeed(true))
    fire(makeEvent({ mock: true }))
    fire(makeEvent({ mock: false }))
    expect(result.current.shown).toEqual(result.current.events)
  })

  it('shown contains only mocked events when mockedOnly=true', () => {
    const { result } = renderHook(() => useNetworkFeed(true))
    fire(makeEvent({ mock: true }))
    fire(makeEvent({ mock: false }))
    act(() => { result.current.setMockedOnly(true) })
    expect(result.current.shown).toHaveLength(1)
    expect(result.current.shown[0].mock).toBe(true)
  })

  it('removes onMessage listener on unmount', () => {
    const { unmount } = renderHook(() => useNetworkFeed(true))
    unmount()
    expect(chrome.runtime.onMessage.removeListener).toHaveBeenCalled()
  })

  it('captures events after logNetwork switches false→true; prior (empty) buffer preserved', () => {
    const { result, rerender } = renderHook(
      ({ logNetwork }: { logNetwork: boolean }) => useNetworkFeed(logNetwork),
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
