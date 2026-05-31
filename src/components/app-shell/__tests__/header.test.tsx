import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Header } from '../header'

describe('Header', () => {
  it('shows the page title', () => {
    render(<Header title="Rules" intercepting setIntercepting={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Rules' })).toBeInTheDocument()
  })

  it('labels the toggle "Intercepting" when on and "Paused" when off', () => {
    const { rerender } = render(<Header title="Rules" intercepting setIntercepting={() => {}} />)
    expect(screen.getByRole('button', { name: /intercepting/i })).toBeInTheDocument()
    rerender(<Header title="Rules" intercepting={false} setIntercepting={() => {}} />)
    expect(screen.getByRole('button', { name: /paused/i })).toBeInTheDocument()
  })

  it('toggles intercepting on click', async () => {
    const setIntercepting = vi.fn()
    render(<Header title="Rules" intercepting setIntercepting={setIntercepting} />)
    await userEvent.click(screen.getByRole('button', { name: /intercepting/i }))
    expect(setIntercepting).toHaveBeenCalledWith(false)
  })

  it('renders the stats badge when provided', () => {
    render(
      <Header
        title="Rules"
        intercepting
        setIntercepting={() => {}}
        badge={{ hits: 5, intercepts: 2, active: 3 }}
      />,
    )
    expect(screen.getByText('3 active')).toBeInTheDocument()
  })
})
