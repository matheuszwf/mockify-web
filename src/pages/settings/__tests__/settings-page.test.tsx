import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'

vi.mock('@/hooks/use-settings', () => ({
  useSettings: vi.fn(() => ({
    settings: { intercepting: true, logNetwork: true, countBadge: false },
    update: vi.fn(),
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
  it('renders 2 toggle rows with correct labels', async () => {
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    expect(screen.getByText('Global interception')).toBeInTheDocument()
    expect(screen.getByText('Live Network logging')).toBeInTheDocument()
    expect(screen.queryByText('Count badge on icon')).not.toBeInTheDocument()
  })

  it('clicking a switch calls update with the toggled value', async () => {
    const { useSettings } = await import('@/hooks/use-settings')
    const updateMock = vi.fn()
    vi.mocked(useSettings).mockReturnValue({
      settings: { intercepting: true, logNetwork: true, countBadge: false },
      update: updateMock,
      loading: false,
    })
    const { SettingsPage } = await import('@/pages/settings/settings-page')
    render(<SettingsPage />)
    const switches = screen.getAllByRole('switch')
    fireEvent.click(switches[0]) // intercepting toggle
    expect(updateMock).toHaveBeenCalledWith({ intercepting: false })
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
