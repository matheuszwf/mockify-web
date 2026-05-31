import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MethodSelect } from '../method-select'
import { MatchSelect } from '../match-select'
import { ModeToggle, MergeHint } from '../mode-toggle'
import { EnableBanner } from '../enable-banner'
import { HeaderRows } from '../header-rows'
import { List } from 'lucide-react'
import type { HeaderRow } from '@/lib/types'

describe('MethodSelect', () => {
  it('opens and selects a method', async () => {
    const onChange = vi.fn()
    render(<MethodSelect value="GET" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button'))
    await userEvent.click(screen.getByText('POST'))
    expect(onChange).toHaveBeenCalledWith('POST')
  })
})

describe('MatchSelect', () => {
  it('shows the current label and selects another', async () => {
    const onChange = vi.fn()
    render(<MatchSelect value="wildcard" onChange={onChange} />)
    expect(screen.getByText('Wildcard')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button'))
    await userEvent.click(screen.getByText('Full URL'))
    expect(onChange).toHaveBeenCalledWith('exact')
  })
})

describe('ModeToggle / MergeHint', () => {
  it('calls onChange when a mode is clicked', async () => {
    const onChange = vi.fn()
    render(<ModeToggle value="replace" onChange={onChange} />)
    await userEvent.click(screen.getByText('merge'))
    expect(onChange).toHaveBeenCalledWith('merge')
  })

  it('explains the active mode', () => {
    const { rerender } = render(<MergeHint mode="merge" />)
    expect(screen.getByText(/keys defined here override/i)).toBeInTheDocument()
    rerender(<MergeHint mode="replace" />)
    expect(screen.getByText(/swaps the whole set/i)).toBeInTheDocument()
  })
})

describe('EnableBanner', () => {
  it('renders title/desc and toggles', async () => {
    const onToggle = vi.fn()
    render(
      <EnableBanner icon={List} tone="text-primary" title="Mock headers" desc="desc" on={false} onToggle={onToggle} />,
    )
    expect(screen.getByText('Mock headers')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch'))
    expect(onToggle).toHaveBeenCalled()
  })
})

describe('HeaderRows', () => {
  it('shows the empty state and adds a row', async () => {
    const onChange = vi.fn()
    render(<HeaderRows rows={[]} onChange={onChange} />)
    expect(screen.getByText('No headers defined.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /add header/i }))
    expect(onChange).toHaveBeenCalledWith([['', '']])
  })

  it('edits a key and removes a row', async () => {
    const rows: HeaderRow[] = [['content-type', 'application/json']]
    const onChange = vi.fn()
    render(<HeaderRows rows={rows} onChange={onChange} />)
    await userEvent.type(screen.getByDisplayValue('content-type'), 'x')
    expect(onChange).toHaveBeenCalledWith([['content-typex', 'application/json']])
    onChange.mockClear()
    await userEvent.click(screen.getByRole('button', { name: /remove header/i }))
    expect(onChange).toHaveBeenCalledWith([])
  })
})
