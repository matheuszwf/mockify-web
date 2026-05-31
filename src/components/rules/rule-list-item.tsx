import type { DragEvent, KeyboardEvent } from 'react'
import type { Rule } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { MethodBadge } from './method-badge'
import { StatusBadge } from './status-badge'
import { CapBadge } from './cap-badge'

interface RuleListItemProps {
  rule: Rule
  active: boolean
  dragging: boolean
  isOver: boolean
  onSelect: () => void
  onToggle: () => void
  onDragStart: (e: DragEvent) => void
  onDragOver: (e: DragEvent) => void
  onDrop: (e: DragEvent) => void
  onDragEnd: () => void
}

export function RuleListItem({
  rule,
  active,
  dragging,
  isOver,
  onSelect,
  onToggle,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: RuleListItemProps) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect()
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      style={{
        // Tokens are stored as full hsl() values, so alpha is applied with literal channels.
        background: active ? 'hsl(156 11% 14% / 0.6)' : undefined,
        borderColor: isOver
          ? 'hsl(145 64% 52%)'
          : active
            ? 'hsl(145 64% 52% / 0.4)'
            : 'transparent',
      }}
      className={cn(
        'group flex cursor-grab flex-col gap-2 rounded-lg border p-3 focus:outline-none focus-visible:ring-1 focus-visible:ring-ring active:cursor-grabbing',
        !active && !isOver && 'hover:bg-secondary/30',
        !rule.on && 'opacity-55',
        dragging && 'opacity-40',
      )}
    >
      <div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'flex-1 truncate text-[13px] font-medium',
              active ? 'text-foreground' : 'text-foreground/90',
            )}
          >
            {rule.name || rule.url}
          </span>
          <Switch checked={rule.on} onCheckedChange={onToggle} onClick={(e) => e.stopPropagation()} />
        </div>
        <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
          {rule.url}
        </span>
      </div>
      <div className="flex items-center gap-2 text-[11px]">
        <MethodBadge m={rule.method} />
        <StatusBadge s={rule.status} />
        {(rule.reqOn || !!rule.reqHeadersOn) && <CapBadge t="REQ" />}
        {(rule.resOn !== false || rule.resHeadersOn !== false) && <CapBadge t="RES" />}
        <span className="ml-auto font-mono text-muted-foreground">{rule.hits} hits</span>
      </div>
    </div>
  )
}
