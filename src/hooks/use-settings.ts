import { useCallback, useEffect, useState } from 'react'
import type { Settings } from '@/lib/types'
import { DEFAULT_SETTINGS } from '@/lib/types'
import { getSettings, setSettings, subscribe } from '@/lib/storage'

/**
 * Loads extension settings from storage, persists partial updates, and stays in
 * sync with writes from other tabs / the background via the storage subscription.
 */
export function useSettings() {
  const [settings, setState] = useState<Settings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getSettings().then((loaded) => {
      if (active) {
        setState(loaded)
        setLoading(false)
      }
    })
    const unsubscribe = subscribe((change) => {
      if (change.settings) setState(change.settings)
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const update = useCallback((patch: Partial<Settings>) => {
    setState((prev) => ({ ...prev, ...patch }))
    void setSettings(patch)
  }, [])

  return { settings, loading, update }
}
