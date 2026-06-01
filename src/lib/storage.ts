import type { NetworkEvent, Rule, Settings } from './types'
import { DEFAULT_SETTINGS } from './types'
import { RULES_SEED } from './seed'

/**
 * Single access point for `chrome.storage.local`. All reads and writes of rules
 * and settings go through here (per AGENTS.md), plus a change subscription so the
 * UI can stay in sync across tabs and react to background writes (e.g. `hits`).
 */

const KEYS = {
  rules: 'rules',
  settings: 'settings',
  networkFeed: 'networkFeed',
} as const

/** Reads the rule list. On first run (key absent) returns the seed. */
export async function getRules(): Promise<Rule[]> {
  const result = await chrome.storage.local.get(KEYS.rules)
  const stored = result[KEYS.rules] as Rule[] | undefined
  return stored ?? RULES_SEED
}

/** Persists the full rule list (order = priority). */
export async function setRules(rules: Rule[]): Promise<void> {
  await chrome.storage.local.set({ [KEYS.rules]: rules })
}

/** Reads settings, falling back to defaults for any missing key. */
export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get(KEYS.settings)
  const stored = result[KEYS.settings] as Partial<Settings> | undefined
  return { ...DEFAULT_SETTINGS, ...stored }
}

/** Merges a partial settings patch over what is stored. */
export async function setSettings(patch: Partial<Settings>): Promise<void> {
  const current = await getSettings()
  await chrome.storage.local.set({ [KEYS.settings]: { ...current, ...patch } })
}

/** Reads the persisted network feed. Returns [] when the key is absent. */
export async function getNetworkFeed(): Promise<NetworkEvent[]> {
  const result = await chrome.storage.local.get(KEYS.networkFeed)
  const stored = result[KEYS.networkFeed] as NetworkEvent[] | undefined
  return stored ?? []
}

/** Writes the network feed to storage (called only when persistLog is on). */
export async function setNetworkFeed(events: NetworkEvent[]): Promise<void> {
  await chrome.storage.local.set({ [KEYS.networkFeed]: events })
}

/** Whichever slices changed in a storage event. */
export interface StorageChange {
  rules?: Rule[]
  settings?: Settings
}

/**
 * Subscribes to `chrome.storage.local` changes for rules/settings. The callback
 * receives only the slices that changed (settings merged over defaults). Returns
 * an unsubscribe function.
 */
export function subscribe(callback: (change: StorageChange) => void): () => void {
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ): void => {
    if (area !== 'local') return
    const change: StorageChange = {}
    if (changes[KEYS.rules]) {
      change.rules = (changes[KEYS.rules].newValue as Rule[] | undefined) ?? []
    }
    if (changes[KEYS.settings]) {
      const next = changes[KEYS.settings].newValue as Partial<Settings> | undefined
      change.settings = { ...DEFAULT_SETTINGS, ...next }
    }
    if (change.rules !== undefined || change.settings !== undefined) callback(change)
  }
  chrome.storage.onChanged.addListener(listener)
  return () => chrome.storage.onChanged.removeListener(listener)
}
