import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { resetChromeMock } from '@/test/mocks/chrome'
import { getSettings, setSettings } from '@/lib/storage'
import { DEFAULT_SETTINGS } from '@/lib/types'
import { useSettings } from './use-settings'

beforeEach(() => {
  resetChromeMock()
})

describe('useSettings', () => {
  it('loads settings from storage on mount', async () => {
    await setSettings({ intercepting: false })
    const { result } = renderHook(() => useSettings())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.settings.intercepting).toBe(false)
  })

  it('falls back to defaults when nothing is stored', async () => {
    const { result } = renderHook(() => useSettings())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS)
  })

  it('persists a partial update', async () => {
    const { result } = renderHook(() => useSettings())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.update({ countBadge: false }))
    expect(result.current.settings.countBadge).toBe(false)
    await waitFor(async () => expect(await getSettings()).toMatchObject({ countBadge: false }))
  })

  it('refreshes when settings change in storage (cross-tab)', async () => {
    const { result } = renderHook(() => useSettings())
    await waitFor(() => expect(result.current.loading).toBe(false))
    await act(async () => {
      await setSettings({ logNetwork: false })
    })
    expect(result.current.settings.logNetwork).toBe(false)
  })
})
