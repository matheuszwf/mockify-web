import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetChromeMock } from '@/test/mocks/chrome'
import App, { initialNav } from '../App'

beforeEach(() => {
  resetChromeMock()
  window.location.hash = ''
})

describe('initialNav', () => {
  it('resolves the hash to a view, defaulting to rules', () => {
    window.location.hash = '#live'
    expect(initialNav()).toBe('live')
    window.location.hash = '#settings'
    expect(initialNav()).toBe('settings')
    window.location.hash = '#nonsense'
    expect(initialNav()).toBe('rules')
    window.location.hash = ''
    expect(initialNav()).toBe('rules')
  })
})

describe('App routing', () => {
  it('renders the Rules view (Hero) by default', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: /intercept any request/i })).toBeInTheDocument()
  })

  it('switches views when a nav item is clicked', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Live Network' }))
    expect(await screen.findByText('Live network')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Settings' }))
    expect(await screen.findByText(/global interception/i)).toBeInTheDocument()
  })

  it('starts on the view named in the hash', async () => {
    window.location.hash = '#settings'
    render(<App />)
    expect(await screen.findByText(/global interception/i)).toBeInTheDocument()
  })

  it('shows stats badge on the Rules view', async () => {
    render(<App />)
    // "intercepts" only appears in the header badge, not in rule list rows
    expect(await screen.findByText(/intercepts/)).toBeInTheDocument()
  })

  it('does NOT show stats badge on the Live Network view', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Live Network' }))
    await screen.findByText('Live network')
    expect(screen.queryByText(/intercepts/)).not.toBeInTheDocument()
  })

  it('shows Export button on the Rules view', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: /intercept any request/i })
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument()
  })

  it('shows a warning-toned toast when intercepting is paused', async () => {
    const { container } = render(<App />)
    await userEvent.click(screen.getByRole('button', { name: /intercepting/i }))
    expect(await screen.findByText('Interception paused')).toBeInTheDocument()
    expect(container.querySelector('.text-amber-400')).toBeInTheDocument()
  })
})
