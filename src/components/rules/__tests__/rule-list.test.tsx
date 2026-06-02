import { useState, type ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRule, type Rule } from '@/lib/types'
import { RuleList } from '../rule-list'

const users: Rule = { ...createRule('r1'), name: 'Users', url: '/api/users', method: 'GET' }
const orders: Rule = { ...createRule('r2'), name: 'Orders', url: '/api/orders', method: 'POST' }

function Harness(props: Partial<ComponentProps<typeof RuleList>>) {
  const [filter, setFilter] = useState('')
  return (
    <RuleList
      rules={[users, orders]}
      selectedId={null}
      filter={filter}
      setFilter={setFilter}
      onSelect={() => {}}
      onToggle={() => {}}
      onAdd={() => {}}
      onReorder={() => {}}
      onClone={() => {}}
      {...props}
    />
  )
}

const row = (name: string) => screen.getByText(name).closest('[role="button"]') as HTMLElement
const fakeDataTransfer = () => ({ effectAllowed: '', dropEffect: '', setData() {}, getData: () => '' })

describe('RuleList', () => {
  it('filters by URL', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByPlaceholderText(/filter by url or method/i), 'orders')
    expect(screen.getByText('Orders')).toBeInTheDocument()
    expect(screen.queryByText('Users')).not.toBeInTheDocument()
  })

  it('filters by method and shows the empty state', async () => {
    render(<Harness />)
    const input = screen.getByPlaceholderText(/filter by url or method/i)
    await userEvent.type(input, 'post')
    expect(screen.getByText('Orders')).toBeInTheDocument()
    expect(screen.queryByText('Users')).not.toBeInTheDocument()

    await userEvent.clear(input)
    await userEvent.type(input, 'zzz')
    expect(screen.getByText('No mocks found')).toBeInTheDocument()
  })

  it('calls onSelect when a row is clicked', async () => {
    const onSelect = vi.fn()
    render(<Harness onSelect={onSelect} />)
    await userEvent.click(row('Users'))
    expect(onSelect).toHaveBeenCalledWith('r1')
  })

  it('toggles via the Switch without selecting the row', async () => {
    const onSelect = vi.fn()
    const onToggle = vi.fn()
    render(<Harness onSelect={onSelect} onToggle={onToggle} />)
    await userEvent.click(screen.getAllByRole('switch')[0])
    expect(onToggle).toHaveBeenCalledWith('r1')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('shows REQ/RES badges when only the headers are enabled', () => {
    const r: Rule = {
      ...createRule('r3'),
      name: 'HeadersOnly',
      resOn: false,
      resHeadersOn: true,
      reqOn: false,
      reqHeadersOn: true,
    }
    render(<Harness rules={[r]} />)
    expect(screen.getByText('RES')).toBeInTheDocument()
    expect(screen.getByText('REQ')).toBeInTheDocument()
  })

  it('hides REQ/RES badges when neither body nor headers are enabled', () => {
    const r: Rule = {
      ...createRule('r4'),
      name: 'Off',
      resOn: false,
      resHeadersOn: false,
      reqOn: false,
      reqHeadersOn: false,
    }
    render(<Harness rules={[r]} />)
    expect(screen.queryByText('RES')).not.toBeInTheDocument()
    expect(screen.queryByText('REQ')).not.toBeInTheDocument()
  })

  it('calls onClone with the row id when Duplicate is clicked, without selecting', async () => {
    const onClone = vi.fn()
    const onSelect = vi.fn()
    render(<Harness onClone={onClone} onSelect={onSelect} />)
    const buttons = screen.getAllByRole('button', { name: /duplicate rule/i })
    await userEvent.click(buttons[0])
    expect(onClone).toHaveBeenCalledWith('r1')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('calls onReorder(dragged, target) on drop', () => {
    const onReorder = vi.fn()
    render(<Harness onReorder={onReorder} />)
    const dt = fakeDataTransfer()
    fireEvent.dragStart(row('Users'), { dataTransfer: dt })
    fireEvent.dragOver(row('Orders'), { dataTransfer: dt })
    fireEvent.drop(row('Orders'), { dataTransfer: dt })
    expect(onReorder).toHaveBeenCalledWith('r1', 'r2')
  })
})
