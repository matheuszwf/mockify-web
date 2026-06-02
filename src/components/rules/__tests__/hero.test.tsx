import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Hero } from '../hero'

describe('Hero', () => {
  it('renders the headline and description copy', () => {
    render(<Hero onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: /intercept any request/i })).toBeInTheDocument()
    expect(screen.getByText(/build your frontend without touching the backend/i)).toBeInTheDocument()
  })

  it('calls onClose when the dismiss button is clicked', async () => {
    const onClose = vi.fn()
    render(<Hero onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: /dismiss/i }))
    expect(onClose).toHaveBeenCalled()
  })
})
