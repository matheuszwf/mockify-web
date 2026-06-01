import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { beforeEach } from 'vitest'

vi.mock('@/hooks/use-network-feed', () => ({
  useNetworkFeed: vi.fn(() => ({
    events: [],
    shown: [],
    mockedOnly: false,
    setMockedOnly: vi.fn(),
    clear: vi.fn(),
  })),
  FEED_CAP: 250,
}))

vi.mock('@/hooks/use-rules', () => ({
  useRules: vi.fn(() => ({ rules: [] })),
}))

beforeEach(() => {
  resetChromeMock()
  vi.clearAllMocks()
})

describe('LivePage', () => {
  it('renders without crashing', async () => {
    const { LivePage } = await import('@/pages/live/live-page')
    render(<LivePage logNetwork={true} onOpenRule={vi.fn()} />)
    // The LiveNetwork card should be present
    expect(screen.getByText('Live network')).toBeInTheDocument()
  })

  it('passes logNetwork to useNetworkFeed', async () => {
    const { useNetworkFeed } = await import('@/hooks/use-network-feed')
    const { LivePage } = await import('@/pages/live/live-page')
    render(<LivePage logNetwork={false} onOpenRule={vi.fn()} />)
    expect(useNetworkFeed).toHaveBeenCalledWith(false)
  })
})
