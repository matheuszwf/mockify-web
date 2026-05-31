import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

interface EnableBannerProps {
  icon: LucideIcon
  tone: string
  title: string
  desc: string
  on: boolean
  onToggle: () => void
}

/** Toggle banner shown at the top of each editor panel. */
export function EnableBanner({ icon: Icon, tone, title, desc, on, onToggle }: EnableBannerProps) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-background/40 p-3.5">
      <Icon className={cn('h-5 w-5', tone)} />
      <div className="flex-1">
        <div className="text-[13px] font-medium">{title}</div>
        <div className="text-[11px] text-muted-foreground">{desc}</div>
      </div>
      <Switch checked={on} onCheckedChange={onToggle} />
    </div>
  )
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <label className="font-mono text-[10px] tracking-widest text-muted-foreground">
        {children}
      </label>
      {right}
    </div>
  )
}
