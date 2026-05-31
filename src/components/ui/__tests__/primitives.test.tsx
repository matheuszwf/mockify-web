import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Button } from '../button'
import { Input } from '../input'
import { Switch } from '../switch'
import { Badge } from '../badge'

/**
 * Minimal guard that the spec-critical primitives keep their `visual-spec.md` §14
 * classes. Not full coverage — just regression protection while aligning to the spec.
 */
describe('primitive classes (visual-spec §14)', () => {
  it('Button default carries the primary fill; icon size is h-9 w-9', () => {
    const { rerender } = render(<Button>x</Button>)
    expect(screen.getByRole('button').className).toContain('bg-primary')
    rerender(<Button size="icon">x</Button>)
    expect(screen.getByRole('button').className).toContain('h-9 w-9')
    rerender(
      <Button variant="outline">x</Button>,
    )
    expect(screen.getByRole('button').className).toContain('border-border')
  })

  it('Input is h-9 with the input border', () => {
    render(<Input placeholder="x" />)
    const input = screen.getByPlaceholderText('x')
    expect(input.className).toContain('h-9')
    expect(input.className).toContain('border-input')
  })

  it('Switch track is h-5 w-9', () => {
    render(<Switch />)
    const sw = screen.getByRole('switch')
    expect(sw.className).toContain('h-5')
    expect(sw.className).toContain('w-9')
  })

  it('Badge base is rounded-md with border + spec padding', () => {
    render(<Badge>x</Badge>)
    const badge = screen.getByText('x')
    expect(badge.className).toContain('rounded-md')
    expect(badge.className).toContain('border')
    expect(badge.className).toContain('px-2')
    expect(badge.className).toContain('py-0.5')
  })
})
