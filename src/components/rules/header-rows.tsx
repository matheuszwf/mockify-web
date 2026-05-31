import { Plus, X } from 'lucide-react'
import type { HeaderRow } from '@/lib/types'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface HeaderRowsProps {
  rows: HeaderRow[]
  onChange: (rows: HeaderRow[]) => void
}

/** Editable key/value header list, wired to update the rule. */
export function HeaderRows({ rows, onChange }: HeaderRowsProps) {
  const list = rows ?? []

  const setKey = (i: number, key: string) =>
    onChange(list.map((row, idx) => (idx === i ? [key, row[1]] : row)))
  const setValue = (i: number, value: string) =>
    onChange(list.map((row, idx) => (idx === i ? [row[0], value] : row)))
  const removeRow = (i: number) => onChange(list.filter((_, idx) => idx !== i))
  const addRow = () => onChange([...list, ['', '']])

  return (
    <div className="flex flex-col gap-2">
      {list.map(([k, v], i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2/5 shrink-0">
            <Input
              value={k}
              onChange={(e) => setKey(i, e.target.value)}
              placeholder="header"
              className="font-mono text-xs"
            />
          </div>
          <div className="flex-1">
            <Input
              value={v}
              onChange={(e) => setValue(i, e.target.value)}
              placeholder="value"
              className="font-mono text-xs"
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => removeRow(i)}
            aria-label="Remove header"
            className="shrink-0 text-muted-foreground hover:text-rose-400"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      {list.length === 0 && (
        <div className="text-[11px] text-muted-foreground">No headers defined.</div>
      )}
      <Button variant="outline" size="sm" onClick={addRow} className="mt-1 self-start">
        <Plus className="h-3.5 w-3.5" /> Add header
      </Button>
    </div>
  )
}
