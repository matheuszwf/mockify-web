type StorageChange = { oldValue?: unknown; newValue?: unknown }
type ChangeListener = (changes: Record<string, StorageChange>, area: string) => void

const storage: Record<string, unknown> = {}
const changeListeners = new Set<ChangeListener>()

function emitChanges(changes: Record<string, StorageChange>): void {
  if (Object.keys(changes).length === 0) return
  for (const listener of changeListeners) listener(changes, 'local')
}

export const chromeMock = {
  storage: {
    local: {
      get: vi.fn((keys?: string | string[] | null) => {
        if (!keys) return Promise.resolve(storage)
        const result: Record<string, unknown> = {}
        const keyList = Array.isArray(keys) ? keys : [keys]
        for (const k of keyList) result[k] = storage[k]
        return Promise.resolve(result)
      }),
      set: vi.fn((items: Record<string, unknown>) => {
        const changes: Record<string, StorageChange> = {}
        for (const [k, v] of Object.entries(items)) {
          changes[k] = { oldValue: storage[k], newValue: v }
          storage[k] = v
        }
        emitChanges(changes)
        return Promise.resolve()
      }),
      remove: vi.fn((keys: string | string[]) => {
        const keyList = Array.isArray(keys) ? keys : [keys]
        const changes: Record<string, StorageChange> = {}
        for (const k of keyList) {
          if (k in storage) {
            changes[k] = { oldValue: storage[k], newValue: undefined }
            delete storage[k]
          }
        }
        emitChanges(changes)
        return Promise.resolve()
      }),
      clear: vi.fn(() => {
        const changes: Record<string, StorageChange> = {}
        for (const k of Object.keys(storage)) {
          changes[k] = { oldValue: storage[k], newValue: undefined }
          delete storage[k]
        }
        emitChanges(changes)
        return Promise.resolve()
      }),
    },
    onChanged: {
      addListener: vi.fn((listener: ChangeListener) => changeListeners.add(listener)),
      removeListener: vi.fn((listener: ChangeListener) => changeListeners.delete(listener)),
    },
  },
  runtime: {
    // Presence of `id` marks the extension context as valid (bridge.ts guards
    // chrome.* calls behind `chrome.runtime?.id`).
    id: 'mock-extension-id',
    sendMessage: vi.fn(() => Promise.resolve()),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onInstalled: {
      addListener: vi.fn(),
    },
    onStartup: {
      addListener: vi.fn(),
    },
    getURL: vi.fn((path: string) => `chrome-extension://mock-id/${path}`),
  },
  tabs: {
    create: vi.fn(),
    query: vi.fn(() => Promise.resolve([])),
    onActivated: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onUpdated: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
  },
  action: {
    setBadgeText: vi.fn(() => Promise.resolve()),
    setBadgeBackgroundColor: vi.fn(() => Promise.resolve()),
    setIcon: vi.fn(() => Promise.resolve()),
    onClicked: {
      addListener: vi.fn(),
    },
  },
}

/** Clears mock storage and change listeners. Call in `beforeEach` for isolation. */
export function resetChromeMock(): void {
  for (const k of Object.keys(storage)) delete storage[k]
  changeListeners.clear()
}
