import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { resetChromeMock } from '@/test/mocks/chrome'
import { getRules, setRules } from '@/lib/storage'
import { RULES_SEED } from '@/lib/seed'
import { useRules } from './use-rules'

beforeEach(() => {
  resetChromeMock()
})

async function mounted() {
  const view = renderHook(() => useRules())
  await waitFor(() => expect(view.result.current.loading).toBe(false))
  return view
}

describe('useRules', () => {
  it('loads the seed on first run', async () => {
    const { result } = await mounted()
    expect(result.current.rules).toEqual(RULES_SEED)
  })

  it('add() prepends a new rule and returns it', async () => {
    const { result } = await mounted()
    let created!: ReturnType<typeof result.current.add>
    act(() => {
      created = result.current.add()
    })
    expect(result.current.rules[0].id).toBe(created.id)
    expect(result.current.rules).toHaveLength(RULES_SEED.length + 1)
  })

  it('toggle() flips `on` and persists', async () => {
    const { result } = await mounted()
    const target = result.current.rules[0]
    act(() => result.current.toggle(target.id))
    expect(result.current.rules[0].on).toBe(!target.on)
    await waitFor(async () =>
      expect((await getRules())[0].on).toBe(!target.on),
    )
  })

  it('update() replaces a rule by id', async () => {
    const { result } = await mounted()
    const edited = { ...result.current.rules[0], name: 'Renamed' }
    act(() => result.current.update(edited))
    expect(result.current.rules[0].name).toBe('Renamed')
  })

  it('remove() drops a rule by id', async () => {
    const { result } = await mounted()
    const id = result.current.rules[0].id
    act(() => result.current.remove(id))
    expect(result.current.rules.find((r) => r.id === id)).toBeUndefined()
  })

  it('reorder() moves the dragged rule to the target index, and no-ops on bad input', async () => {
    const { result } = await mounted()
    const [a, b] = result.current.rules
    act(() => result.current.reorder(a.id, b.id))
    expect(result.current.rules[0].id).toBe(b.id)
    expect(result.current.rules[1].id).toBe(a.id)

    const before = result.current.rules.map((r) => r.id)
    act(() => result.current.reorder(a.id, a.id))
    act(() => result.current.reorder('nope', b.id))
    expect(result.current.rules.map((r) => r.id)).toEqual(before)
  })

  it('reflects external storage changes', async () => {
    const { result } = await mounted()
    const trimmed = [result.current.rules[0]]
    await act(async () => {
      await setRules(trimmed)
    })
    expect(result.current.rules).toEqual(trimmed)
  })
})
