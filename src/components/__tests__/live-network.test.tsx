import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LiveNetwork } from '@/components/live/live-network'
import type { NetworkEvent, Rule } from '@/lib/types'
import { createRule } from '@/lib/types'

function makeEvent(overrides: Partial<NetworkEvent> = {}): NetworkEvent {
  return {
    id: 'ev1',
    t: '12:04:21',
    m: 'GET',
    s: 200,
    ms: 42,
    url: 'https://example.com/api/users',
    mock: true,
    ruleId: 'r1',
    ...overrides,
  }
}

const defaultRule: Rule = { ...createRule('r1'), name: 'Get users', url: '/api/users' }

function renderFeed(overrides: Partial<Parameters<typeof LiveNetwork>[0]> = {}) {
  const ev = makeEvent()
  const props = {
    feed: [ev],
    shown: [ev],
    rules: [defaultRule],
    mockedOnly: false,
    setMockedOnly: vi.fn(),
    onClear: vi.fn(),
    onOpenRule: vi.fn(),
    ...overrides,
  }
  return { ...render(<LiveNetwork {...props} />), props }
}

describe('LiveNetwork — column headers', () => {
  it('renders all 6 column headers', () => {
    renderFeed()
    for (const col of ['TIME', 'METHOD', 'URL', 'STATUS', 'LATENCY', 'SOURCE']) {
      expect(screen.getByText(col)).toBeInTheDocument()
    }
  })
})

describe('LiveNetwork — mocked row', () => {
  it('renders MOCKED source badge for mock=true event', () => {
    renderFeed()
    expect(screen.getByText('MOCKED')).toBeInTheDocument()
  })

  it('renders "Go to rule" button when ruleId matches a rule', () => {
    renderFeed()
    expect(screen.getByRole('button', { name: /go to rule/i })).toBeInTheDocument()
  })

  it('calls onOpenRule with ruleId when "Go to rule" is clicked', () => {
    const { props } = renderFeed()
    fireEvent.click(screen.getByRole('button', { name: /go to rule/i }))
    expect(props.onOpenRule).toHaveBeenCalledWith('r1')
  })
})

describe('LiveNetwork — passthrough row', () => {
  it('renders PASS source badge for mock=false event', () => {
    const ev = makeEvent({ mock: false, ruleId: undefined })
    renderFeed({ feed: [ev], shown: [ev] })
    expect(screen.getByText('PASS')).toBeInTheDocument()
  })

  it('does NOT render "Go to rule" button for passthrough rows', () => {
    const ev = makeEvent({ mock: false, ruleId: undefined })
    renderFeed({ feed: [ev], shown: [ev] })
    expect(screen.queryByRole('button', { name: /go to rule/i })).not.toBeInTheDocument()
  })
})

describe('LiveNetwork — "Go to rule" visibility', () => {
  it('does NOT render "Go to rule" when ruleId has no match in rules list', () => {
    const ev = makeEvent({ mock: true, ruleId: 'unknown-id' })
    renderFeed({ feed: [ev], shown: [ev] })
    expect(screen.queryByRole('button', { name: /go to rule/i })).not.toBeInTheDocument()
  })
})

describe('LiveNetwork — latency', () => {
  it('renders latency with amber class when ms > 500', () => {
    const ev = makeEvent({ ms: 501 })
    renderFeed({ feed: [ev], shown: [ev] })
    const cell = screen.getByText('501ms')
    expect(cell).toHaveClass('text-amber-400')
  })

  it('renders latency with muted class when ms <= 500', () => {
    const ev = makeEvent({ ms: 500 })
    renderFeed({ feed: [ev], shown: [ev] })
    const cell = screen.getByText('500ms')
    expect(cell).toHaveClass('text-muted-foreground')
  })

  it('renders "—" when ms is null', () => {
    const ev = makeEvent({ ms: null })
    renderFeed({ feed: [ev], shown: [ev] })
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})

describe('LiveNetwork — filter and clear', () => {
  it('clicking "Mocked only" calls setMockedOnly with toggled value', () => {
    const { props } = renderFeed({ mockedOnly: false })
    fireEvent.click(screen.getByText(/mocked only/i))
    expect(props.setMockedOnly).toHaveBeenCalledWith(true)
  })

  it('clicking "Clear" calls onClear', () => {
    const { props } = renderFeed()
    fireEvent.click(screen.getByText(/clear/i))
    expect(props.onClear).toHaveBeenCalled()
  })

  it('shows empty state when shown=[]', () => {
    renderFeed({ shown: [] })
    expect(screen.getByText(/buffer empty/i)).toBeInTheDocument()
  })
})

describe('LiveNetwork — event count', () => {
  it('header shows feed.length, not shown.length, when filter is active', () => {
    const ev1 = makeEvent({ id: 'e1', mock: true })
    const ev2 = makeEvent({ id: 'e2', mock: false })
    // feed has 2, shown has 1 (mocked-only active)
    renderFeed({ feed: [ev1, ev2], shown: [ev1], mockedOnly: true })
    expect(screen.getByText('2 events')).toBeInTheDocument()
  })
})
