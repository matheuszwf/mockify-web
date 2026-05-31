import { cn } from '@/lib/utils'

/** Neutral capability badge (REQ / RES), quieter than method/status. */
export function CapBadge({ t, className }: { t: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border border-border bg-muted/60 px-1.5 py-0 text-[9px] font-medium leading-tight tracking-wide text-muted-foreground',
        className,
      )}
    >
      {t}
    </span>
  )
}
