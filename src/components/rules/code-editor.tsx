import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { Braces } from 'lucide-react'
import { cn } from '@/lib/utils'

/** One indentation level inside the code editor. */
const INDENT = '  '

/** Max visible lines before the editor scrolls. */
const MAX_H = Math.round(20 * 12.5 * 1.7 + 24) // 20 lines × line-height + p-3 padding

/** Minimal JSON syntax highlighter — returns highlighted spans for one line. */
function hlLine(line: string): ReactNode {
  const re = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|(-?\d+\.?\d*)|([{}[\],])/g
  const out: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) out.push(<span key={k++}>{line.slice(last, m.index)}</span>)
    if (m[1] !== undefined) {
      if (m[2]) {
        out.push(
          <span key={k++} className="text-sky-300">
            {m[1]}
          </span>,
        )
        out.push(
          <span key={k++} className="text-muted-foreground">
            {m[2]}
          </span>,
        )
      } else {
        out.push(
          <span key={k++} className="text-emerald-400">
            {m[1]}
          </span>,
        )
      }
    } else if (m[3]) {
      out.push(
        <span key={k++} className="text-pink-400">
          {m[3]}
        </span>,
      )
    } else if (m[4]) {
      out.push(
        <span key={k++} className="text-amber-400">
          {m[4]}
        </span>,
      )
    } else if (m[5]) {
      out.push(
        <span key={k++} className="text-muted-foreground">
          {m[5]}
        </span>,
      )
    }
    last = re.lastIndex
  }
  if (last < line.length) out.push(<span key={k++}>{line.slice(last)}</span>)
  return out.length ? out : <span> </span>
}

interface CodeEditorProps {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  error?: string | null
}

export function CodeEditor({ value, onChange, placeholder, error }: CodeEditorProps) {
  const text = value || ''
  const lines = text.length ? text.split('\n') : ['']
  const ref = useRef<HTMLTextAreaElement>(null)
  const caret = useRef<number | null>(null)

  // Restore the caret after a Tab edit re-renders the controlled textarea.
  useLayoutEffect(() => {
    if (caret.current !== null && ref.current) {
      ref.current.selectionStart = ref.current.selectionEnd = caret.current
      caret.current = null
    }
  })

  // Tab indents (2 spaces); Shift+Tab outdents the caret's line by up to 2.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return
    e.preventDefault()
    const ta = e.currentTarget
    const start = ta.selectionStart
    const end = ta.selectionEnd

    if (e.shiftKey) {
      const lineStart = text.lastIndexOf('\n', start - 1) + 1
      const lead = text.slice(lineStart).match(/^ +/)?.[0].length ?? 0
      const remove = Math.min(INDENT.length, lead)
      if (remove === 0) return
      onChange(text.slice(0, lineStart) + text.slice(lineStart + remove))
      caret.current = Math.max(lineStart, start - remove)
      return
    }

    onChange(text.slice(0, start) + INDENT + text.slice(end))
    caret.current = start + INDENT.length
  }

  const handleFormat = () => {
    try {
      onChange(JSON.stringify(JSON.parse(text), null, 2))
    } catch {
      // invalid JSON — leave content unchanged
    }
  }

  return (
    <div>
      <div
        className={cn(
          'relative overflow-hidden rounded-md border bg-background/60 font-mono text-[12.5px] leading-[1.7]',
          error ? 'border-rose-500/60' : 'border-border',
        )}
      >
        <button
          type="button"
          onClick={handleFormat}
          className="absolute right-3 top-3 z-10 flex cursor-pointer items-center gap-1 rounded border border-border bg-card/80 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Braces className="h-3 w-3" />
          Format
        </button>

        {/*
        CSS Grid overlay: highlight div and textarea share the same grid cell [1,1].
        The highlight div (in normal flow) drives the cell height, and the textarea
        stretches to fill it via grid's default align-self:stretch. Both scroll
        together inside the overflow container — this avoids the absolute-inset-0
        height mismatch that appears when a maxHeight scroll container is used.
      */}
        <div className="overflow-auto" style={{ minHeight: 132, maxHeight: MAX_H }}>
          <div className="grid grid-cols-1">
            <div
              className="col-start-1 row-start-1 select-none p-3"
              aria-hidden="true"
              style={{ pointerEvents: 'none' }}
            >
              {lines.map((ln, i) => (
                <div key={i} className="flex">
                  <span className="w-9 shrink-0 pr-3 text-right text-muted-foreground/50">
                    {i + 1}
                  </span>
                  <span className="whitespace-pre">{ln ? hlLine(ln) : ' '}</span>
                </div>
              ))}
            </div>
            <textarea
              ref={ref}
              value={text}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              spellCheck={false}
              wrap="off"
              placeholder={placeholder}
              className="col-start-1 row-start-1 resize-none whitespace-pre bg-transparent p-3 pl-12 font-mono text-[12.5px] leading-[1.7] text-transparent caret-foreground outline-none placeholder:text-muted-foreground/50"
            />
          </div>
        </div>
      </div>
      {error && <p className="mt-1.5 text-[11px] text-rose-400">{error}</p>}
    </div>
  )
}
