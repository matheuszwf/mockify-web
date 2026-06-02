import { useRef, useState, type DragEvent } from 'react'
import { Plus, Search } from 'lucide-react'
import type { Rule } from '@/lib/types'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import { RuleListItem } from './rule-list-item'

interface RuleListProps {
  rules: Rule[]
  selectedId: string | null
  filter: string
  setFilter: (v: string) => void
  onSelect: (id: string) => void
  onToggle: (id: string) => void
  onClone: (id: string) => void
  onAdd: () => void
  onReorder: (draggedId: string, targetId: string) => void
}

export function RuleList({
  rules,
  selectedId,
  filter,
  setFilter,
  onSelect,
  onToggle,
  onClone,
  onAdd,
  onReorder,
}: RuleListProps) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const dragIdRef = useRef<string | null>(null)

  const q = filter.toLowerCase()
  const filtered = rules.filter(
    (r) => r.url.toLowerCase().includes(q) || r.method.toLowerCase().includes(q),
  )

  const endDrag = () => {
    dragIdRef.current = null
    setDragId(null)
    setOverId(null)
  }

  return (
    <TooltipProvider>
      <Card className="flex flex-col overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border p-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter by URL or method…"
              className="pl-8"
            />
          </div>
          <Button size="icon" onClick={onAdd} aria-label="New mock">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2"
          style={{ maxHeight: 784 }}
        >
          {filtered.length === 0 && (
            <div className="px-3 py-10 text-center text-sm text-muted-foreground">
              No mocks found
            </div>
          )}
          {filtered.map((r) => (
            <RuleListItem
              key={r.id}
              rule={r}
              active={r.id === selectedId}
              dragging={r.id === dragId}
              isOver={r.id === overId && !!dragId && dragId !== r.id}
              onSelect={() => onSelect(r.id)}
              onToggle={() => onToggle(r.id)}
              onClone={() => onClone(r.id)}
              onDragStart={(e: DragEvent) => {
                dragIdRef.current = r.id
                setDragId(r.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e: DragEvent) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                if (dragIdRef.current) setOverId(r.id)
              }}
              onDrop={(e: DragEvent) => {
                e.preventDefault()
                if (dragIdRef.current) onReorder(dragIdRef.current, r.id)
                endDrag()
              }}
              onDragEnd={endDrag}
            />
          ))}
        </div>
      </Card>
    </TooltipProvider>
  )
}
