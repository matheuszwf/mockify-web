import { Hero } from '@/components/rules/hero'

/** Placeholder Rules screen — the list + editor land in Phase 2. */
export function RulesPage() {
  return (
    <div className="flex flex-col gap-5">
      <Hero />
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        Rules editor coming soon.
      </div>
    </div>
  )
}
