import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sidebar } from '../sidebar'

describe('Sidebar', () => {
  it('renders the three nav items', () => {
    render(<Sidebar nav="rules" setNav={() => {}} />)
    expect(screen.getByRole('button', { name: 'Rules' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Live Network' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument()
  })

  it('calls setNav with the clicked item id', async () => {
    const setNav = vi.fn()
    render(<Sidebar nav="rules" setNav={setNav} />)
    await userEvent.click(screen.getByRole('button', { name: 'Live Network' }))
    expect(setNav).toHaveBeenCalledWith('live')
  })

  it('marks the active item with aria-current', () => {
    render(<Sidebar nav="settings" setNav={() => {}} />)
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Rules' })).not.toHaveAttribute('aria-current')
  })
})
