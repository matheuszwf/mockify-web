import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'

const showMock = vi.fn()

vi.mock('@/components/app-shell/toast', () => ({
  useToastContext: vi.fn(() => ({ show: showMock })),
}))

vi.mock('@/hooks/use-settings', () => ({
  useSettings: vi.fn(() => ({
    settings: { intercepting: true, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: [], heroDismissed: false },
    update: vi.fn(),
    loading: false,
  })),
}))

vi.mock('@/hooks/use-rules', () => ({
  useRules: vi.fn(() => ({ rules: [], replaceAll: vi.fn() })),
}))

vi.mock('@/lib/io', () => ({
  downloadRules: vi.fn(),
  parseRulesFile: vi.fn(() => []),
  readFileAsText: vi.fn(async () => '[]'),
}))

beforeEach(() => {
  resetChromeMock()
  vi.clearAllMocks()
})

describe('SettingsPage', () => {
  it('renders 3 toggle rows with correct labels', async () => {
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    expect(screen.getByText('Global interception')).toBeInTheDocument()
    expect(screen.getByText('Live Network logging')).toBeInTheDocument()
    expect(screen.getByText('Persist network log')).toBeInTheDocument()
  })

  it('clicking a switch calls update with the toggled value', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    const updateMock = vi.fn()
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: true, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: [], heroDismissed: false },
      update: updateMock,
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const switches = screen.getAllByRole('switch')
    fireEvent.click(switches[0]) // intercepting toggle (true → false)
    expect(updateMock).toHaveBeenCalledWith({ intercepting: false })
  })

  it('persistLog toggle renders and calls update with toggled value (T8)', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    const updateMock = vi.fn()
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: true, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: [], heroDismissed: false },
      update: updateMock,
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const switches = screen.getAllByRole('switch')
    fireEvent.click(switches[2]) // persistLog: false → true
    expect(updateMock).toHaveBeenCalledWith({ persistLog: true })
  })

  it('feedCap number input renders with the current setting value (T9)', async () => {
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const input = screen.getByRole('spinbutton')
    expect(input).toHaveValue(200)
  })

  it('feedCap input saves on blur and clamps values below 50 to 50 (T9)', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    const updateMock = vi.fn()
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: true, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: [], heroDismissed: false },
      update: updateMock,
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const input = screen.getByRole('spinbutton')
    fireEvent.change(input, { target: { value: '10' } })
    fireEvent.blur(input)
    expect(updateMock).toHaveBeenCalledWith({ feedCap: 50 })
  })

  it('feedCap input clamps values above 500 to 500 on blur (T9)', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    const updateMock = vi.fn()
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: true, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: [], heroDismissed: false },
      update: updateMock,
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const input = screen.getByRole('spinbutton')
    fireEvent.change(input, { target: { value: '999' } })
    fireEvent.blur(input)
    expect(updateMock).toHaveBeenCalledWith({ feedCap: 500 })
  })

  it('feedCap input saves the valid value on blur without clamping (T9)', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    const updateMock = vi.fn()
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: true, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: [], heroDismissed: false },
      update: updateMock,
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const input = screen.getByRole('spinbutton')
    fireEvent.change(input, { target: { value: '300' } })
    fireEvent.blur(input)
    expect(updateMock).toHaveBeenCalledWith({ feedCap: 300 })
  })

  it('shows a warning toast when intercepting is turned off', async () => {
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const switches = screen.getAllByRole('switch')
    fireEvent.click(switches[0]) // intercepting: true → false
    expect(showMock).toHaveBeenCalledWith('Interception paused', 'warning')
  })

  it('shows a success toast when intercepting is turned on', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: false, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: [], heroDismissed: false },
      update: vi.fn(),
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const switches = screen.getAllByRole('switch')
    fireEvent.click(switches[0]) // intercepting: false → true
    expect(showMock).toHaveBeenCalledWith('Intercepting enabled', 'success')
  })

  it('shows a success toast when logNetwork is toggled', async () => {
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const switches = screen.getAllByRole('switch')
    fireEvent.click(switches[1]) // logNetwork: true → false
    expect(showMock).toHaveBeenCalledWith('Live Network logging disabled', 'success')
  })

  it('Export button is present', async () => {
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument()
  })

  it('Import button is present', async () => {
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    expect(screen.getByRole('button', { name: /import/i })).toBeInTheDocument()
  })
})

describe('SettingsPage — origin management', () => {
  async function renderWithOrigins(origins: string[], updateMock = vi.fn()) {
    const { useSettings } = await import('@/hooks/use-settings')
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: true, logNetwork: true, countBadge: false, persistLog: false, feedCap: 200, enabledOrigins: origins, heroDismissed: false },
      update: updateMock,
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    return updateMock
  }

  it('shows empty state when no origins are enabled', async () => {
    await renderWithOrigins([])
    expect(screen.getByText(/no origins enabled/i)).toBeInTheDocument()
  })

  it('shows each enabled origin in the list', async () => {
    await renderWithOrigins(['http://localhost:3000', 'https://app.dev'])
    expect(screen.getByText('http://localhost:3000')).toBeInTheDocument()
    expect(screen.getByText('https://app.dev')).toBeInTheDocument()
  })

  it('normalises a full URL to its origin before saving', async () => {
    const updateMock = await renderWithOrigins([])
    const input = screen.getByPlaceholderText(/https:\/\/localhost/i)
    fireEvent.change(input, { target: { value: 'https://app.dev/some/path?q=1' } })
    fireEvent.click(screen.getByRole('button', { name: /add origin/i }))
    expect(updateMock).toHaveBeenCalledWith({ enabledOrigins: ['https://app.dev'] })
  })

  it('rejects an unparseable string and does not call update', async () => {
    const updateMock = await renderWithOrigins([])
    const input = screen.getByPlaceholderText(/https:\/\/localhost/i)
    fireEvent.change(input, { target: { value: 'not a url' } })
    fireEvent.click(screen.getByRole('button', { name: /add origin/i }))
    expect(updateMock).not.toHaveBeenCalled()
    expect(screen.getByText(/invalid/i)).toBeInTheDocument()
  })

  it('ignores a duplicate origin silently', async () => {
    const updateMock = await renderWithOrigins(['http://localhost:3000'])
    const input = screen.getByPlaceholderText(/https:\/\/localhost/i)
    fireEvent.change(input, { target: { value: 'http://localhost:3000' } })
    fireEvent.click(screen.getByRole('button', { name: /add origin/i }))
    expect(updateMock).not.toHaveBeenCalled()
  })

  it('remove button deletes only the target origin', async () => {
    const updateMock = await renderWithOrigins(['http://localhost:3000', 'https://app.dev'])
    const removeButtons = screen.getAllByRole('button', { name: /remove origin/i })
    fireEvent.click(removeButtons[0]) // remove http://localhost:3000
    expect(updateMock).toHaveBeenCalledWith({ enabledOrigins: ['https://app.dev'] })
  })
})
