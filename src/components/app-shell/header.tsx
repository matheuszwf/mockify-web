import type { ReactNode } from 'react'
import { Power, Wifi } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface HeaderBadge {
  hits: number
  intercepts: number
  active: number
}

interface HeaderProps {
  title: string
  badge?: HeaderBadge | null
  intercepting: boolean
  setIntercepting: (v: boolean) => void
  children?: ReactNode
}

export function Header({ title, badge, intercepting, setIntercepting, children }: HeaderProps) {
  return (
    <header className="flex h-[60px] shrink-0 items-center gap-3 border-b border-border px-6">
      <h1 className="text-[17px] font-semibold tracking-tight">{title}</h1>
      {badge && (
        <div className="hidden items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs text-muted-foreground md:flex">
          <Wifi
            className={cn('h-3.5 w-3.5', intercepting ? 'text-primary' : 'text-muted-foreground')}
          />
          <span className="text-foreground">{badge.hits}</span> hits
          <span className="text-muted-foreground/70">·</span>
          <span className="text-foreground">{badge.intercepts}</span> intercepts
          <span className="text-muted-foreground/70">·</span>
          <span className="text-primary">{badge.active} active</span>
        </div>
      )}
      <div className="ml-auto flex items-center gap-2">
        {children}
        <div className="mx-1 h-6 w-px bg-border" />
        <Button
          onClick={() => setIntercepting(!intercepting)}
          variant={intercepting ? 'default' : 'outline'}
          className={cn(!intercepting && 'text-muted-foreground')}
        >
          <Power className="h-4 w-4" />
          {intercepting ? 'Intercepting' : 'Paused'}
        </Button>
      </div>
    </header>
  )
}
