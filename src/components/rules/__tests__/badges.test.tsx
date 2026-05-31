import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MethodBadge } from '../method-badge'
import { StatusBadge } from '../status-badge'
import { CapBadge } from '../cap-badge'

describe('MethodBadge', () => {
  it('renders the verb with its accent tone', () => {
    render(<MethodBadge m="GET" />)
    const el = screen.getByText('GET')
    expect(el.className).toContain('text-emerald-400')
  })

  it('uses rose for DELETE', () => {
    render(<MethodBadge m="DELETE" />)
    expect(screen.getByText('DELETE').className).toContain('text-rose-400')
  })
})

describe('StatusBadge', () => {
  it.each([
    [200, 'text-emerald-400'],
    [301, 'text-sky-400'],
    [204, 'text-sky-400'],
    [404, 'text-amber-400'],
    [500, 'text-rose-400'],
  ])('tones %i as %s', (status, tone) => {
    render(<StatusBadge s={status} />)
    expect(screen.getByText(String(status)).className).toContain(tone)
  })
})

describe('CapBadge', () => {
  it('renders its label', () => {
    render(<CapBadge t="REQ" />)
    expect(screen.getByText('REQ')).toBeInTheDocument()
  })

  it('uses the same text size as the other badges', () => {
    render(<CapBadge t="RES" />)
    const el = screen.getByText('RES')
    expect(el.className).toContain('text-xs')
    expect(el.className).not.toContain('text-[9px]')
  })
})
