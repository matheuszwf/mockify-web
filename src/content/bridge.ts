import { getRules, getSettings } from '@/lib/storage'
import type { Settings } from '@/lib/types'
import type { MockifyRuntimeMessage, MockifyWindowMessage } from '@/lib/messages'

/**
 * Single activation gate — the only place that decides whether this context
 * should intercept requests. Checks both the global pause toggle and the
 * per-origin allowlist.
 *
 * Future hybrid override (per-tab ON/OFF) slots in here without changing
 * bridge.ts anywhere else.
 */
export function _computeActive(settings: Settings): boolean {
  return settings.intercepting && settings.enabledOrigins.includes(location.origin)
}

// Guard all Chrome API calls: content scripts can outlive an extension reload,
// causing "Extension context invalidated" errors on any chrome.* call.
function isContextValid(): boolean {
  try {
    return !!chrome.runtime?.id
  } catch {
    return false
  }
}

async function pushUpdate(): Promise<void> {
  if (!isContextValid()) return
  try {
    const [rules, settings] = await Promise.all([getRules(), getSettings()])
    window.postMessage(
      {
        source: 'mockify-bridge',
        type: 'MOCKIFY_UPDATE',
        rules,
        settings,
        active: _computeActive(settings),
      } as MockifyWindowMessage,
      '*',
    )
  } catch {
    // Extension context invalidated mid-call — nothing to do.
  }
}

function handleStorageChange(changes: Record<string, chrome.storage.StorageChange>): void {
  if ('rules' in changes || 'settings' in changes) {
    void pushUpdate()
  }
}

function handleWindowMessage(event: MessageEvent): void {
  if (event.data?.source !== 'mockify-main') return
  if (event.data?.type !== 'MOCKIFY_EVENT') return
  if (!isContextValid()) return
  const msg: MockifyRuntimeMessage = { type: 'NETWORK_EVENT', event: event.data.event }
  chrome.runtime.sendMessage(msg).catch(() => {})
}

chrome.storage.onChanged.addListener(handleStorageChange)
window.addEventListener('message', handleWindowMessage)

// Start the storage read immediately so rules arrive as early as possible.
// Also re-push after DOM is ready to catch any changes that race with load.
void pushUpdate()
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void pushUpdate(), { once: true })
}

export const _pushUpdate = pushUpdate

export function __teardown(): void {
  chrome.storage.onChanged.removeListener(handleStorageChange)
  window.removeEventListener('message', handleWindowMessage)
}
