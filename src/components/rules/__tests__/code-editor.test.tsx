import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CodeEditor } from '../code-editor'

describe('CodeEditor', () => {
  it('shows a gutter line number per line', () => {
    render(<CodeEditor value={'{\n  "ok": true\n}'} onChange={() => {}} />)
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('highlights JSON keys, values and numbers', () => {
    const { container } = render(<CodeEditor value={'{"a": 1, "b": true}'} onChange={() => {}} />)
    expect(container.querySelector('.text-sky-300')?.textContent).toContain('"a"')
    expect(container.querySelector('.text-amber-400')?.textContent).toBe('1')
    expect(container.querySelector('.text-pink-400')?.textContent).toBe('true')
  })

  it('reports edits through onChange', async () => {
    const onChange = vi.fn()
    render(<CodeEditor value="" onChange={onChange} placeholder="// empty" />)
    await userEvent.type(screen.getByRole('textbox'), 'x')
    expect(onChange).toHaveBeenCalledWith('x')
  })

  it('inserts two spaces when Tab is pressed', () => {
    const onChange = vi.fn()
    render(<CodeEditor value="ab" onChange={onChange} />)
    const ta = screen.getByRole('textbox') as HTMLTextAreaElement
    ta.setSelectionRange(0, 0)
    fireEvent.keyDown(ta, { key: 'Tab' })
    expect(onChange).toHaveBeenCalledWith('  ab')
  })

  it('outdents the line by up to two spaces on Shift+Tab', () => {
    const onChange = vi.fn()
    render(<CodeEditor value="    ab" onChange={onChange} />)
    const ta = screen.getByRole('textbox') as HTMLTextAreaElement
    ta.setSelectionRange(4, 4)
    fireEvent.keyDown(ta, { key: 'Tab', shiftKey: true })
    expect(onChange).toHaveBeenCalledWith('  ab')
  })

  it('renders a Format button', () => {
    render(<CodeEditor value="{}" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /format/i })).toBeInTheDocument()
  })

  it('Format pretty-prints valid JSON', async () => {
    const onChange = vi.fn()
    render(<CodeEditor value='{"a":1,"b":true}' onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /format/i }))
    expect(onChange).toHaveBeenCalledWith('{\n  "a": 1,\n  "b": true\n}')
  })

  it('Format does not call onChange on invalid JSON', async () => {
    const onChange = vi.fn()
    render(<CodeEditor value="not json" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /format/i }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the inline error message when error is set', () => {
    render(<CodeEditor value="{ bad" onChange={() => {}} error="Invalid JSON: oops" />)
    expect(screen.getByText('Invalid JSON: oops')).toBeInTheDocument()
  })

  it('does not render an error message when error is absent', () => {
    render(<CodeEditor value="{}" onChange={() => {}} />)
    expect(screen.queryByText(/invalid json/i)).not.toBeInTheDocument()
  })

  it('stays editable while an error is shown', async () => {
    const onChange = vi.fn()
    render(<CodeEditor value="" onChange={onChange} error="Invalid JSON: x" />)
    await userEvent.type(screen.getByRole('textbox'), 'y')
    expect(onChange).toHaveBeenCalledWith('y')
  })
})
