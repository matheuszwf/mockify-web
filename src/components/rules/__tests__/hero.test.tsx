import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Hero } from '../hero'

describe('Hero', () => {
  it('renders the headline and description copy', () => {
    render(<Hero />)
    expect(screen.getByRole('heading', { name: /intercept any request/i })).toBeInTheDocument()
    expect(screen.getByText(/build your frontend without touching the backend/i)).toBeInTheDocument()
  })
})
