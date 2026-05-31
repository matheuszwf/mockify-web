import { cn } from '@/lib/utils'

/** Neutral capability badge (REQ / RES), quieter than method/status. */
export function CapBadge({ t, className }: { t: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs font-medium leading-tight tracking-wide text-muted-foreground',
        className,
      )}
    >
      {t}
    </span>
  )
}
