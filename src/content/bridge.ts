import { getRules, getSettings } from '@/lib/storage'
import type { MockifyRuntimeMessage, MockifyWindowMessage } from '@/lib/messages'

async function pushUpdate(): Promise<void> {
  const [rules, settings] = await Promise.all([getRules(), getSettings()])
  window.postMessage(
    { source: 'mockify-bridge', type: 'MOCKIFY_UPDATE', rules, settings } as MockifyWindowMessage,
    '*',
  )
}

function handleStorageChange(changes: Record<string, chrome.storage.StorageChange>): void {
  if ('rules' in changes || 'settings' in changes) {
    void pushUpdate()
  }
}

function handleWindowMessage(event: MessageEvent): void {
  if (event.data?.source !== 'mockify-main') return
  if (event.data?.type !== 'MOCKIFY_EVENT') return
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
