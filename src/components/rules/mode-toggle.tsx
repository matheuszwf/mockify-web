import type { CombineMode } from '@/lib/types'
import { cn } from '@/lib/utils'

const MODES: CombineMode[] = ['replace', 'merge']

export function ModeToggle({
  value,
  onChange,
}: {
  value: CombineMode
  onChange: (m: CombineMode) => void
}) {
  return (
    <div className="flex rounded-md border border-border p-0.5">
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          className={cn(
            'cursor-pointer rounded-sm px-2.5 py-1 text-[11px] font-medium capitalize',
            value === m ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {m}
        </button>
      ))}
    </div>
  )
}

export function MergeHint({ mode }: { mode: CombineMode }) {
  return (
    <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
      {mode === 'merge' ? (
        <>
          <span className="text-foreground/80">Merge</span> — keys defined here override the
          originals; the rest is kept.
        </>
      ) : (
        <>
          <span className="text-foreground/80">Replace</span> — swaps the whole set with the content
          above.
        </>
      )}
    </p>
  )
}
