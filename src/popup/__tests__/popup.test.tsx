import { render, screen, fireEvent, act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { createRule } from '@/lib/types'

const updateMock = vi.fn()
const toggleMock = vi.fn()
const showMock = vi.fn()

vi.mock('@/components/app-shell/toast', () => ({
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useToastContext: vi.fn(() => ({ show: showMock })),
}))

vi.mock('@/hooks/use-settings', () => ({
  useSettings: vi.fn(() => ({
    settings: {
      intercepting: true,
      logNetwork: true,
      countBadge: true,
      persistLog: false,
      feedCap: 200,
      enabledOrigins: [],
    },
    update: updateMock,
    loading: false,
  })),
}))

vi.mock('@/hooks/use-rules', () => ({
  useRules: vi.fn(() => ({
    rules: [
      { ...createRule('r1'), name: 'Get users', on: true, hits: 10 },
      { ...createRule('r2'), name: 'Create order', on: false, hits: 5 },
    ],
    toggle: toggleMock,
  })),
}))

beforeEach(() => {
  resetChromeMock()
  vi.clearAllMocks()
  // Default: active tab is a normal webpage
  vi.mocked(chrome.tabs.query).mockResolvedValue([
    { id: 1, url: 'http://localhost:3000/app' } as chrome.tabs.Tab,
  ])
})

async function renderPopup() {
  const { Popup } = await import('@/popup/popup')
  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(<Popup />)
  })
  return result
}

describe('Popup — structure', () => {
  it('renders the "Open panel" button', async () => {
    await renderPopup()
    expect(screen.getByRole('button', { name: /open mockify/i })).toBeInTheDocument()
  })

  it('"Open panel" calls chrome.tabs.create with the panel URL', async () => {
    await renderPopup()
    fireEvent.click(screen.getByRole('button', { name: /open mockify/i }))
    expect(chrome.tabs.create).toHaveBeenCalledWith({
      url: expect.stringContaining('index.html'),
    })
  })
})

describe('Popup — stats', () => {
  it('shows hit count (sum of rule.hits), rule count and active count', async () => {
    await renderPopup()
    // hits: 10+5=15, rules: 2, active: 1 (only r1 is on)
    // Numbers and labels may be in separate spans — check by text content of parent
    expect(screen.getByText('15')).toBeInTheDocument()
    expect(screen.getByText((_, el) => el?.textContent?.trim() === '2 rules')).toBeInTheDocument()
    expect(screen.getByText('1 active')).toBeInTheDocument()
  })
})

describe('Popup — global toggles', () => {
  it('clicking Intercepting switch calls update with toggled value', async () => {
    await renderPopup()
    const switches = screen.getAllByRole('switch')
    fireEvent.click(switches[0])
    expect(updateMock).toHaveBeenCalledWith({ intercepting: false })
  })
})

describe('Popup — this site', () => {
  it('shows the current tab origin', async () => {
    await renderPopup()
    expect(screen.getByText('http://localhost:3000')).toBeInTheDocument()
  })

  it('"Enable on this site" adds the current origin to enabledOrigins when off', async () => {
    await renderPopup()
    const enableSwitch = screen.getByRole('switch', { name: /enable on this site/i })
    fireEvent.click(enableSwitch)
    expect(updateMock).toHaveBeenCalledWith({ enabledOrigins: ['http://localhost:3000'] })
  })

  it('"Enable on this site" removes the current origin when it is already enabled', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    vi.mocked(useSettings).mockReturnValue({
      settings: {
        intercepting: true, logNetwork: true, countBadge: true,
        persistLog: false, feedCap: 200,
        enabledOrigins: ['http://localhost:3000'],
        heroDismissed: false,
      },
      update: updateMock,
      loading: false,
    })
    await renderPopup()
    const enableSwitch = screen.getByRole('switch', { name: /enable on this site/i })
    fireEvent.click(enableSwitch)
    expect(updateMock).toHaveBeenCalledWith({ enabledOrigins: [] })
  })

  it('shows "not available" message for chrome:// pages', async () => {
    vi.mocked(chrome.tabs.query).mockResolvedValue([
      { id: 1, url: 'chrome://extensions/' } as chrome.tabs.Tab,
    ])
    await renderPopup()
    expect(screen.getByText(/not available on this page/i)).toBeInTheDocument()
  })
})

describe('Popup — rules list', () => {
  it('shows all rules regardless of on/off status', async () => {
    await renderPopup()
    expect(screen.getByText('Get users')).toBeInTheDocument()
    expect(screen.getByText('Create order')).toBeInTheDocument()
  })

  it('toggle switch on an active rule calls toggle(ruleId)', async () => {
    await renderPopup()
    const ruleSwitch = screen.getByRole('switch', { name: /toggle get users/i })
    fireEvent.click(ruleSwitch)
    expect(toggleMock).toHaveBeenCalledWith('r1')
  })

  it('toggle switch on an inactive rule calls toggle(ruleId)', async () => {
    await renderPopup()
    const ruleSwitch = screen.getByRole('switch', { name: /toggle create order/i })
    fireEvent.click(ruleSwitch)
    expect(toggleMock).toHaveBeenCalledWith('r2')
  })
})
