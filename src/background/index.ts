import { getRules, getSettings, setRules } from '@/lib/storage'
import type { HttpMethod, NetworkEvent, Settings } from '@/lib/types'
import type { MockifyEvent } from '@/lib/messages'

const DEBOUNCE_MS = 100

let cachedSettings: Settings | null = null
const pendingHits = new Map<string, number>()
let flushTimer: ReturnType<typeof setTimeout> | null = null

async function getOrCacheSettings(): Promise<Settings> {
  if (cachedSettings !== null) return cachedSettings
  cachedSettings = await getSettings()
  return cachedSettings
}

function scheduleFlush(): void {
  if (flushTimer !== null) clearTimeout(flushTimer)
  flushTimer = setTimeout(() => {
    flushTimer = null
    void flush()
  }, DEBOUNCE_MS)
}

async function flush(): Promise<void> {
  if (pendingHits.size === 0) return
  const batch = new Map(pendingHits)
  pendingHits.clear()
  const rules = await getRules()
  let changed = false
  for (const [ruleId, count] of batch) {
    const rule = rules.find((r) => r.id === ruleId)
    if (rule) {
      rule.hits += count
      changed = true
    }
  }
  if (changed) await setRules(rules)
}

/** Parses a URL to its origin; returns undefined for unparseable or non-http(s) URLs. */
function tryParseOrigin(url: string): string | undefined {
  try {
    const u = new URL(url)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return undefined
    return u.origin
  } catch {
    return undefined
  }
}

/**
 * Updates the toolbar badge color for a specific tab to signal interception state:
 *   green  = active (intercepting and origin is enabled)
 *   amber  = paused globally (intercepting=false)
 *   grey   = dormant on this site (origin not in allowlist)
 */
export function _updateTabIcon(tabId: number, url: string | undefined, settings: Settings): void {
  const origin = url ? tryParseOrigin(url) : undefined
  const isActive = !!origin && settings.intercepting && settings.enabledOrigins.includes(origin)
  const isPaused = !settings.intercepting

  const color = isActive ? '#22c55e' : isPaused ? '#f59e0b' : '#6b7280'
  chrome.action.setBadgeBackgroundColor({ color, tabId })

  // Clear the badge text for non-active tabs; the active badge text is managed
  // separately by the session hit counter (set globally by the existing mechanism).
  if (!isActive) {
    chrome.action.setBadgeText({ text: '', tabId })
  }
}

chrome.storage.onChanged.addListener((changes) => {
  if ('settings' in changes) {
    cachedSettings = null
    // Re-apply icon state for all tabs when settings change
    void getOrCacheSettings().then((settings) => {
      chrome.tabs.query({}, (tabs) => {
        for (const tab of tabs) {
          if (tab.id != null) _updateTabIcon(tab.id, tab.url, settings)
        }
      })
    })
  }
})

chrome.tabs.onActivated.addListener(() => {
  void getOrCacheSettings().then((settings) => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (tab?.id != null) _updateTabIcon(tab.id, tab.url, settings)
    })
  })
})

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return
  void getOrCacheSettings().then((settings) => {
    _updateTabIcon(tabId, tab.url, settings)
  })
})

chrome.runtime.onMessage.addListener(async (msg: unknown, sender: chrome.runtime.MessageSender): Promise<void> => {
  if (typeof msg !== 'object' || msg === null) return
  const m = msg as { type?: string; event?: MockifyEvent }
  if (m.type !== 'NETWORK_EVENT' || !m.event) return
  const event = m.event

  const settings = await getOrCacheSettings()

  if (event.mock && event.ruleId) {
    const current = pendingHits.get(event.ruleId) ?? 0
    pendingHits.set(event.ruleId, current + 1)
    scheduleFlush()
  }

  if (settings.logNetwork) {
    const tabUrl = sender.tab?.url ? tryParseOrigin(sender.tab.url) : undefined
    if (!tabUrl || !settings.enabledOrigins.includes(tabUrl)) return

    const networkEvent: NetworkEvent = {
      id: crypto.randomUUID(),
      t: new Date().toTimeString().slice(0, 8),
      m: event.method as HttpMethod,
      s: event.status,
      ms: event.ms,
      url: event.url,
      mock: event.mock,
      ruleId: event.ruleId,
      tabId: sender.tab?.id,
      tabUrl,
    }
    // Fire-and-forget — "Receiving end does not exist" is expected when the
    // panel is not open; swallow it so the service worker does not crash.
    chrome.runtime.sendMessage({ type: 'FEED_EVENT', event: networkEvent }).catch(() => {})
  }
})

// Popup is now the default action — onClicked is not registered.
// See manifest.json action.default_popup.

chrome.action.onClicked  // referenced to ensure the type is available; no listener added
