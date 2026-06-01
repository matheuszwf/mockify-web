import { useCallback, useEffect, useRef, useState } from 'react'
import type { NetworkEvent } from '@/lib/types'
import { getNetworkFeed, setNetworkFeed } from '@/lib/storage'

export function useNetworkFeed(logNetwork: boolean, persistLog: boolean, feedCap: number) {
  const [events, setEvents] = useState<NetworkEvent[]>([])
  const [mockedOnly, setMockedOnly] = useState(false)
  const logNetworkRef = useRef(logNetwork)
  const persistLogRef = useRef(persistLog)
  const feedCapRef = useRef(feedCap)
  // Blocks the save effect while the initial storage load is in flight, preventing
  // the empty-state from racing ahead of the async read and wiping stored events.
  const loadingRef = useRef(false)

  useEffect(() => { logNetworkRef.current = logNetwork }, [logNetwork])
  useEffect(() => { feedCapRef.current = feedCap }, [feedCap])

  // Load from storage whenever persistLog becomes true (re-runs if toggled).
  useEffect(() => {
    if (!persistLog) return
    loadingRef.current = true
    let active = true
    getNetworkFeed().then((stored) => {
      if (!active) return
      if (stored.length > 0) setEvents(stored)
      loadingRef.current = false
    })
    return () => {
      active = false
      loadingRef.current = false
    }
  }, [persistLog])

  // Clear storage when persistLog switches true → false.
  useEffect(() => {
    if (persistLogRef.current && !persistLog) {
      void setNetworkFeed([])
    }
    persistLogRef.current = persistLog
  }, [persistLog])

  // Save to storage on every events change — guarded so it never fires during load.
  useEffect(() => {
    if (!persistLog || loadingRef.current) return
    void setNetworkFeed(events)
  }, [events, persistLog])

  useEffect(() => {
    const onMessage = (msg: unknown) => {
      if (typeof msg !== 'object' || msg === null) return
      const m = msg as { type?: string; event?: NetworkEvent }
      if (m.type !== 'FEED_EVENT' || !m.event) return
      if (!logNetworkRef.current) return
      setEvents((prev) => [m.event!, ...prev].slice(0, feedCapRef.current))
    }
    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
  }, [])

  const clear = useCallback(() => setEvents([]), [])

  const shown = mockedOnly ? events.filter((e) => e.mock) : events

  return { events, shown, mockedOnly, setMockedOnly, clear }
}
