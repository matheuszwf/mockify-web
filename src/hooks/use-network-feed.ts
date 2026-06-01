import { useCallback, useEffect, useRef, useState } from 'react'
import type { NetworkEvent } from '@/lib/types'
import { getNetworkFeed, setNetworkFeed } from '@/lib/storage'

export function useNetworkFeed(logNetwork: boolean, persistLog: boolean, feedCap: number) {
  const [events, setEvents] = useState<NetworkEvent[]>([])
  const [mockedOnly, setMockedOnly] = useState(false)
  const logNetworkRef = useRef(logNetwork)
  const persistLogRef = useRef(persistLog)

  useEffect(() => { logNetworkRef.current = logNetwork }, [logNetwork])

  // Load persisted events on mount (only when persistLog is true at mount time)
  useEffect(() => {
    if (!persistLog) return
    let active = true
    getNetworkFeed().then((stored) => {
      if (active && stored.length > 0) setEvents(stored)
    })
    return () => { active = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Clear storage when persistLog switches true → false
  useEffect(() => {
    if (persistLogRef.current && !persistLog) {
      void setNetworkFeed([])
    }
    persistLogRef.current = persistLog
  }, [persistLog])

  // Save events to storage whenever they change (only when persistLog is on)
  useEffect(() => {
    if (!persistLog) return
    void setNetworkFeed(events)
  }, [events, persistLog])

  useEffect(() => {
    const onMessage = (msg: unknown) => {
      if (typeof msg !== 'object' || msg === null) return
      const m = msg as { type?: string; event?: NetworkEvent }
      if (m.type !== 'FEED_EVENT' || !m.event) return
      if (!logNetworkRef.current) return
      setEvents((prev) => [m.event!, ...prev].slice(0, feedCap))
    }
    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
  }, [feedCap])

  const clear = useCallback(() => {
    setEvents([])
  }, [])

  const shown = mockedOnly ? events.filter((e) => e.mock) : events

  return { events, shown, mockedOnly, setMockedOnly, clear }
}
