import { useCallback, useEffect, useRef, useState } from 'react'
import type { NetworkEvent } from '@/lib/types'

export const FEED_CAP = 250

export function useNetworkFeed(logNetwork: boolean) {
  const [events, setEvents] = useState<NetworkEvent[]>([])
  const [mockedOnly, setMockedOnly] = useState(false)
  const logNetworkRef = useRef(logNetwork)

  useEffect(() => {
    logNetworkRef.current = logNetwork
  }, [logNetwork])

  useEffect(() => {
    const onMessage = (msg: unknown) => {
      if (typeof msg !== 'object' || msg === null) return
      const m = msg as { type?: string; event?: NetworkEvent }
      if (m.type !== 'NETWORK_EVENT' || !m.event) return
      if (!logNetworkRef.current) return
      setEvents((prev) => [m.event!, ...prev].slice(0, FEED_CAP))
    }
    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
  }, [])

  const clear = useCallback(() => setEvents([]), [])

  const shown = mockedOnly ? events.filter((e) => e.mock) : events

  return { events, shown, mockedOnly, setMockedOnly, clear }
}
