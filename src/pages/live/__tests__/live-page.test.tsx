import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { resetChromeMock } from '@/test/mocks/chrome'
import { beforeEach } from 'vitest'

vi.mock('@/hooks/use-rules', () => ({
  useRules: vi.fn(() => ({ rules: [] })),
}))

beforeEach(() => {
  resetChromeMock()
  vi.clearAllMocks()
})

function makeFeed(overrides = {}) {
  return {
    events: [],
    shown: [],
    mockedOnly: false,
    setMockedOnly: vi.fn(),
    clear: vi.fn(),
    ...overrides,
  }
}

describe('LivePage', () => {
  it('renders the LiveNetwork card', async () => {
    const { LivePage } = await import('@/pages/live/live-page')
    render(<LivePage feed={makeFeed()} onOpenRule={vi.fn()} />)
    expect(screen.getByText('Live network')).toBeInTheDocument()
  })

  it('reflects the feed event count in the header', async () => {
    const { LivePage } = await import('@/pages/live/live-page')
    render(<LivePage feed={makeFeed()} onOpenRule={vi.fn()} />)
    expect(screen.getByText('0 events')).toBeInTheDocument()
  })
})
