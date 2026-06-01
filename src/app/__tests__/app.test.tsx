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
    expect(await screen.findByText(/settings coming soon/i)).toBeInTheDocument()
  })

  it('starts on the view named in the hash', async () => {
    window.location.hash = '#settings'
    render(<App />)
    expect(await screen.findByText(/settings coming soon/i)).toBeInTheDocument()
  })

  it('shows a warning-toned toast when intercepting is paused', async () => {
    const { container } = render(<App />)
    await userEvent.click(screen.getByRole('button', { name: /intercepting/i }))
    expect(await screen.findByText('Interception paused')).toBeInTheDocument()
    expect(container.querySelector('.text-amber-400')).toBeInTheDocument()
  })
})
