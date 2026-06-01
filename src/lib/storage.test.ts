import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { DEFAULT_SETTINGS } from './types'
import { RULES_SEED } from './seed'
import { getNetworkFeed, getRules, getSettings, setNetworkFeed, setRules, setSettings, subscribe } from './storage'
import type { NetworkEvent } from './types'

beforeEach(() => {
  resetChromeMock()
})

describe('getRules / setRules', () => {
  it('returns the seed when no rules are stored', async () => {
    expect(await getRules()).toEqual(RULES_SEED)
  })

  it('returns the stored rules when present', async () => {
    const rules = [{ ...RULES_SEED[0], id: 'only' }]
    await setRules(rules)
    expect(await getRules()).toEqual(rules)
  })

  it('persists the exact array passed', async () => {
    await setRules([])
    expect(await getRules()).toEqual([])
  })
})

describe('getSettings / setSettings', () => {
  it('falls back to defaults when nothing is stored', async () => {
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS)
  })

  it('fills missing keys from defaults', async () => {
    await chrome.storage.local.set({ settings: { intercepting: false } })
    expect(await getSettings()).toEqual({ ...DEFAULT_SETTINGS, intercepting: false })
  })

  it('merges a partial patch over what is stored', async () => {
    await setSettings({ logNetwork: false })
    await setSettings({ countBadge: false })
    expect(await getSettings()).toEqual({
      ...DEFAULT_SETTINGS,
      logNetwork: false,
      countBadge: false,
    })
  })
})

describe('getNetworkFeed / setNetworkFeed', () => {
  const makeEvent = (id: string): NetworkEvent => ({
    id,
    t: '12:00:00',
    m: 'GET',
    s: 200,
    ms: 10,
    url: 'https://example.com/api',
    mock: true,
    ruleId: 'r1',
  })

  it('returns [] when the key is absent', async () => {
    expect(await getNetworkFeed()).toEqual([])
  })

  it('returns stored events when present', async () => {
    const events = [makeEvent('e1'), makeEvent('e2')]
    await setNetworkFeed(events)
    expect(await getNetworkFeed()).toEqual(events)
  })

  it('overwrites previous value on subsequent writes', async () => {
    await setNetworkFeed([makeEvent('e1')])
    await setNetworkFeed([makeEvent('e2')])
    const result = await getNetworkFeed()
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('e2')
  })

  it('persists an empty array', async () => {
    await setNetworkFeed([makeEvent('e1')])
    await setNetworkFeed([])
    expect(await getNetworkFeed()).toEqual([])
  })
})

describe('subscribe', () => {
  it('fires when rules change', async () => {
    const cb = vi.fn()
    subscribe(cb)
    await setRules([])
    expect(cb).toHaveBeenCalledWith(expect.objectContaining({ rules: [] }))
  })

  it('fires with merged settings when settings change', async () => {
    const cb = vi.fn()
    subscribe(cb)
    await setSettings({ intercepting: false })
    expect(cb).toHaveBeenCalledWith(
      expect.objectContaining({ settings: { ...DEFAULT_SETTINGS, intercepting: false } }),
    )
  })

  it('ignores changes to unrelated keys', async () => {
    const cb = vi.fn()
    subscribe(cb)
    await chrome.storage.local.set({ feedLog: [1, 2, 3] })
    expect(cb).not.toHaveBeenCalled()
  })

  it('stops firing after unsubscribe', async () => {
    const cb = vi.fn()
    const unsubscribe = subscribe(cb)
    unsubscribe()
    await setRules([])
    expect(cb).not.toHaveBeenCalled()
  })
})
