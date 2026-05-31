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
})
