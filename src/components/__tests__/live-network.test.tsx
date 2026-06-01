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
    feedCap: 200,
    ...overrides,
  }
  return { ...render(<LiveNetwork {...props} />), props }
}

describe('LiveNetwork — column headers', () => {
  it('renders 6 column headers (no RULE column)', () => {
    renderFeed()
    for (const col of ['TIME', 'METHOD', 'URL', 'STATUS', 'LATENCY', 'SOURCE']) {
      expect(screen.getByText(col)).toBeInTheDocument()
    }
    expect(screen.queryByText('RULE')).not.toBeInTheDocument()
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

describe('LiveNetwork — rule name inline (A2)', () => {
  it('shows rule name inline in the URL cell when event is mocked with a matching rule', () => {
    renderFeed()
    expect(screen.getByText('Get users')).toBeInTheDocument()
  })

  it('does NOT show rule name for passthrough rows', () => {
    const ev = makeEvent({ mock: false, ruleId: undefined })
    renderFeed({ feed: [ev], shown: [ev] })
    expect(screen.queryByText('Get users')).not.toBeInTheDocument()
  })

  it('does NOT show rule name when ruleId has no match in the rules list', () => {
    const ev = makeEvent({ mock: true, ruleId: 'unknown' })
    renderFeed({ feed: [ev], shown: [ev] })
    expect(screen.queryByText('Get users')).not.toBeInTheDocument()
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

describe('LiveNetwork — header (A4)', () => {
  it('does not show an event count label in the header', () => {
    const ev1 = makeEvent({ id: 'e1', mock: true })
    const ev2 = makeEvent({ id: 'e2', mock: false })
    renderFeed({ feed: [ev1, ev2], shown: [ev1], mockedOnly: true })
    // "2 events" or "N events" must not appear in the card header area
    expect(screen.queryByText('2 events')).not.toBeInTheDocument()
    expect(screen.queryByText('1 events')).not.toBeInTheDocument()
  })
})

describe('LiveNetwork — search field (A3)', () => {
  it('renders the search input with placeholder "Search rule"', () => {
    renderFeed()
    expect(screen.getByPlaceholderText('Search rule')).toBeInTheDocument()
  })

  it('filters rows by URL (case-insensitive)', () => {
    const ev = makeEvent({ url: 'https://example.com/api/users' })
    renderFeed({ feed: [ev], shown: [ev] })
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: 'API/USERS' } })
    expect(screen.queryByText(/buffer empty/i)).not.toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: 'no-match-xyz' } })
    expect(screen.getByText(/no events match/i)).toBeInTheDocument()
  })

  it('filters rows by HTTP method', () => {
    const ev = makeEvent({ m: 'POST' })
    renderFeed({ feed: [ev], shown: [ev] })
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: 'post' } })
    expect(screen.queryByText(/no events match/i)).not.toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: 'delete' } })
    expect(screen.getByText(/no events match/i)).toBeInTheDocument()
  })

  it('filters rows by status code', () => {
    const ev = makeEvent({ s: 404 })
    renderFeed({ feed: [ev], shown: [ev] })
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: '404' } })
    expect(screen.queryByText(/no events match/i)).not.toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: '500' } })
    expect(screen.getByText(/no events match/i)).toBeInTheDocument()
  })

  it('filters rows by rule name', () => {
    renderFeed()
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: 'get users' } })
    expect(screen.queryByText(/no events match/i)).not.toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('Search rule'), { target: { value: 'nonexistent rule' } })
    expect(screen.getByText(/no events match/i)).toBeInTheDocument()
  })

  it('shows X button to clear search when query is non-empty', () => {
    renderFeed()
    const input = screen.getByPlaceholderText('Search rule')
    fireEvent.change(input, { target: { value: 'test' } })
    const clearBtn = screen.getByRole('button', { name: /clear search/i })
    fireEvent.click(clearBtn)
    expect(input).toHaveValue('')
  })
})

describe('LiveNetwork — origin filter', () => {
  // The origin filter is a custom dropdown: a trigger button labelled with the
  // current selection, opened on click, whose options are buttons selected on
  // mousedown.
  it('shows "All origins" on the trigger by default', () => {
    renderFeed()
    expect(screen.getByRole('button', { name: 'All origins' })).toBeInTheDocument()
  })

  it('populates the dropdown with distinct tabUrl values from the feed', () => {
    const ev1 = makeEvent({ id: 'e1', tabUrl: 'http://localhost:3000' })
    const ev2 = makeEvent({ id: 'e2', tabUrl: 'https://app.dev' })
    renderFeed({ feed: [ev1, ev2], shown: [ev1, ev2] })
    fireEvent.click(screen.getByRole('button', { name: 'All origins' }))
    expect(screen.getByRole('button', { name: 'http://localhost:3000' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'https://app.dev' })).toBeInTheDocument()
  })

  it('selecting an origin hides events from other origins', () => {
    const ev1 = makeEvent({ id: 'e1', url: 'https://api.local/users', tabUrl: 'http://localhost:3000' })
    const ev2 = makeEvent({ id: 'e2', url: 'https://api.remote/orders', tabUrl: 'https://app.dev' })
    renderFeed({ feed: [ev1, ev2], shown: [ev1, ev2] })
    fireEvent.click(screen.getByRole('button', { name: 'All origins' }))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'http://localhost:3000' }))
    expect(screen.getByText('https://api.local/users')).toBeInTheDocument()
    expect(screen.queryByText('https://api.remote/orders')).not.toBeInTheDocument()
  })

  it('events without tabUrl appear only under "All origins"', () => {
    const withTab = makeEvent({ id: 'e1', url: 'https://example.com/a', tabUrl: 'http://localhost:3000' })
    const noTab = makeEvent({ id: 'e2', url: 'https://example.com/b', tabUrl: undefined })
    renderFeed({ feed: [withTab, noTab], shown: [withTab, noTab] })
    fireEvent.click(screen.getByRole('button', { name: 'All origins' }))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'http://localhost:3000' }))
    expect(screen.getByText('https://example.com/a')).toBeInTheDocument()
    expect(screen.queryByText('https://example.com/b')).not.toBeInTheDocument()
    // Switching back to All origins reveals the no-tab event
    fireEvent.click(screen.getByRole('button', { name: 'http://localhost:3000' }))
    fireEvent.mouseDown(screen.getByRole('button', { name: 'All origins' }))
    expect(screen.getByText('https://example.com/b')).toBeInTheDocument()
  })
})

describe('LiveNetwork — dynamic footer', () => {
  it('footer shows the feedCap prop value', () => {
    renderFeed({ feedCap: 350 })
    expect(screen.getByText('buffer: 350 events')).toBeInTheDocument()
  })

  it('footer does not show the hard-coded 250', () => {
    renderFeed({ feedCap: 200 })
    expect(screen.getByText('buffer: 200 events')).toBeInTheDocument()
    expect(screen.queryByText('buffer: 250 events')).not.toBeInTheDocument()
  })
})
