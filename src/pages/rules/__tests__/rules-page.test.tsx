import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetChromeMock } from '@/test/mocks/chrome'
import { setRules, getRules, setSettings, getSettings } from '@/lib/storage'
import { createRule } from '@/lib/types'
import { ToastProvider } from '@/components/app-shell/toast'
import { RulesPage } from '../rules-page'

const TEST_RULES = [
  { ...createRule('r1'), name: 'Current user', on: true },
  { ...createRule('r2'), name: 'Feature flags', on: true },
]

beforeEach(async () => {
  resetChromeMock()
  await setRules(TEST_RULES)
})

const renderPage = (ui: ReactElement = <RulesPage />) =>
  render(<ToastProvider>{ui}</ToastProvider>)

describe('RulesPage', () => {
  it('loads the seed and shows the first rule in the editor', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Current user')).toBeInTheDocument())
  })

  it('selecting a row loads that rule into the editor', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('Feature flags')).toBeInTheDocument())
    await userEvent.click(screen.getByText('Feature flags').closest('[role="button"]')!)
    expect(screen.getByDisplayValue('Feature flags')).toBeInTheDocument()
  })

  it('adds a new rule and selects it', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByRole('button', { name: 'New mock' })).toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: 'New mock' }))
    expect(screen.getByDisplayValue('New route')).toBeInTheDocument()
  })

  it('saves an edit and shows the toast', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Current user')).toBeInTheDocument())
    await userEvent.type(screen.getByDisplayValue('Current user'), ' 2')
    await userEvent.click(screen.getByRole('button', { name: /save rule/i }))
    expect(screen.getByText('Rule saved')).toBeInTheDocument()
    await waitFor(async () =>
      expect((await getRules()).some((r) => r.name === 'Current user 2')).toBe(true),
    )
  })

  it('duplicates a rule: selects the clone and shows a toast', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Current user')).toBeInTheDocument())
    const duplicateButtons = screen.getAllByRole('button', { name: /duplicate rule/i })
    await userEvent.click(duplicateButtons[0])
    expect(screen.getByText('Rule duplicated')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Current user (copy)')).toBeInTheDocument()
  })

  it('shows the hero by default and hides it (persisting) when dismissed', async () => {
    renderPage()
    const dismiss = await screen.findByRole('button', { name: /dismiss/i })
    await userEvent.click(dismiss)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /dismiss/i })).not.toBeInTheDocument(),
    )
    expect((await getSettings()).heroDismissed).toBe(true)
  })

  it('does not show the hero when it was previously dismissed', async () => {
    await setSettings({ heroDismissed: true })
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Current user')).toBeInTheDocument())
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /dismiss/i })).not.toBeInTheDocument(),
    )
  })

  it('shows a toast when a rule is toggled off', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Current user')).toBeInTheDocument())
    await userEvent.click(screen.getAllByRole('switch')[0])
    expect(screen.getByText('Rule disabled')).toBeInTheDocument()
  })
})
