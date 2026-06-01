import { getRules, getSettings, setRules } from '@/lib/storage'
import type { HttpMethod, NetworkEvent, Settings } from '@/lib/types'
import type { MockifyEvent } from '@/lib/messages'

const DEBOUNCE_MS = 100

let cachedSettings: Settings | null = null
let interceptCount = 0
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

async function initBadge(): Promise<void> {
  const settings = await getOrCacheSettings()
  if (!settings.countBadge) {
    await chrome.action.setBadgeText({ text: '' })
  }
}

chrome.storage.onChanged.addListener((changes) => {
  if ('settings' in changes) {
    cachedSettings = null
  }
})

chrome.runtime.onMessage.addListener(async (msg: unknown): Promise<void> => {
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

  if (settings.countBadge) {
    interceptCount += 1
    await chrome.action.setBadgeText({ text: String(interceptCount) })
    await chrome.action.setBadgeBackgroundColor({ color: '#22c55e' })
  }

  if (settings.logNetwork) {
    const networkEvent: NetworkEvent = {
      id: crypto.randomUUID(),
      t: new Date().toTimeString().slice(0, 8),
      m: event.method as HttpMethod,
      s: event.status,
      ms: event.ms,
      url: event.url,
      mock: event.mock,
      ruleId: event.ruleId,
    }
    // Fire-and-forget — "Receiving end does not exist" is expected when the
    // panel is not open; swallow it so the service worker does not crash.
    chrome.runtime.sendMessage({ type: 'FEED_EVENT', event: networkEvent }).catch(() => {})
  }
})

chrome.runtime.onInstalled.addListener(() => {
  void initBadge()
})

chrome.runtime.onStartup.addListener(() => {
  void initBadge()
})

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('src/app/index.html') })
})
