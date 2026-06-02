import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRule, type Rule } from '@/lib/types'
import { RuleEditor } from '../rule-editor'

const rule: Rule = { ...createRule('r1'), name: 'Hi', method: 'GET' }

describe('RuleEditor', () => {
  it('shows an empty state with no rule', () => {
    render(<RuleEditor rule={null} onChange={() => {}} onSave={() => {}} onDelete={() => {}} />)
    expect(screen.getByText('No mock selected')).toBeInTheDocument()
  })

  it('renders the rule fields', () => {
    render(<RuleEditor rule={rule} onChange={() => {}} onSave={() => {}} onDelete={() => {}} />)
    expect(screen.getByDisplayValue('Hi')).toBeInTheDocument()
    expect(screen.getByText(/rule_id: r1/)).toBeInTheDocument()
  })

  it('edits the name through onChange', async () => {
    const onChange = vi.fn()
    render(<RuleEditor rule={rule} onChange={onChange} onSave={() => {}} onDelete={() => {}} />)
    await userEvent.type(screen.getByDisplayValue('Hi'), '!')
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ name: 'Hi!' }))
  })

  it('switches to the Request tab', async () => {
    render(<RuleEditor rule={rule} onChange={() => {}} onSave={() => {}} onDelete={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Request' }))
    expect(screen.getByText('Rewrite request payload')).toBeInTheDocument()
  })

  it('fires save and delete', async () => {
    const onSave = vi.fn()
    const onDelete = vi.fn()
    render(<RuleEditor rule={rule} onChange={() => {}} onSave={onSave} onDelete={onDelete} />)
    await userEvent.click(screen.getByRole('button', { name: /save rule/i }))
    await userEvent.click(screen.getByRole('button', { name: /delete/i }))
    expect(onSave).toHaveBeenCalled()
    expect(onDelete).toHaveBeenCalled()
  })

  it('shows an inline error and disables Save for an invalid response body', async () => {
    const onSave = vi.fn()
    const bad: Rule = { ...createRule('r1'), body: '{ bad', contentType: 'application/json' }
    render(<RuleEditor rule={bad} onChange={() => {}} onSave={onSave} onDelete={() => {}} />)
    expect(screen.getByText(/invalid json/i)).toBeInTheDocument()
    const save = screen.getByRole('button', { name: /save rule/i })
    expect(save).toBeDisabled()
    await userEvent.click(save)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('enables Save for valid and for empty bodies', () => {
    const valid: Rule = { ...createRule('r1'), body: '{"ok":true}' }
    const { unmount } = render(
      <RuleEditor rule={valid} onChange={() => {}} onSave={() => {}} onDelete={() => {}} />,
    )
    expect(screen.getByRole('button', { name: /save rule/i })).not.toBeDisabled()
    unmount()

    const empty: Rule = { ...createRule('r1'), body: '' }
    render(<RuleEditor rule={empty} onChange={() => {}} onSave={() => {}} onDelete={() => {}} />)
    expect(screen.getByRole('button', { name: /save rule/i })).not.toBeDisabled()
  })

  it('disables Save for an invalid request body while on the Response tab and marks the Request tab', () => {
    const bad: Rule = {
      ...createRule('r1'),
      reqOn: true,
      reqBody: '{ bad',
      reqContentType: 'application/json',
    }
    render(<RuleEditor rule={bad} onChange={() => {}} onSave={() => {}} onDelete={() => {}} />)
    // Still on the Response tab — the request error is not visible here…
    expect(screen.queryByText(/invalid json/i)).not.toBeInTheDocument()
    // …but Save is blocked and the Request tab is flagged.
    expect(screen.getByRole('button', { name: /save rule/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Request' }).querySelector('.bg-rose-500')).toBeTruthy()
  })

  it('does not block Save when the invalid body belongs to a disabled section', () => {
    const off: Rule = { ...createRule('r1'), resOn: false, body: '{ bad' }
    render(<RuleEditor rule={off} onChange={() => {}} onSave={() => {}} onDelete={() => {}} />)
    expect(screen.getByRole('button', { name: /save rule/i })).not.toBeDisabled()
  })
})
