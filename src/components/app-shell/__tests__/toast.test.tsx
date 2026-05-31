import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, renderHook, screen } from '@testing-library/react'
import { Toast, useToast } from '../toast'

describe('Toast', () => {
  it('renders nothing when hidden', () => {
    const { container } = render(<Toast show={false} message="Saved" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders the message when shown', () => {
    render(<Toast show message="Rule saved" />)
    expect(screen.getByText('Rule saved')).toBeInTheDocument()
  })

  it('is anchored to the top of the screen', () => {
    const { container } = render(<Toast show message="Saved" />)
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.className).toContain('top-6')
    expect(wrapper.className).not.toContain('bottom-6')
  })

  it('renders the warning tone with an amber accent', () => {
    const { container } = render(<Toast show message="Interception paused" tone="warning" />)
    const card = container.querySelector('.shadow-xl') as HTMLElement
    expect(card.className).toContain('border-amber-500/40')
    expect(container.querySelector('.text-amber-400')).toBeInTheDocument()
  })
})

describe('useToast', () => {
  afterEach(() => vi.useRealTimers())

  it('shows a message and auto-hides after 1600ms', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useToast())
    expect(result.current.toast.show).toBe(false)

    act(() => result.current.show('Rule saved'))
    expect(result.current.toast).toEqual({ show: true, message: 'Rule saved', tone: 'success' })

    act(() => vi.advanceTimersByTime(1600))
    expect(result.current.toast.show).toBe(false)
  })
})
