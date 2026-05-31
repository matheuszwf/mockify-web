import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

/** One indentation level inside the code editor. */
const INDENT = '  '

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
}

export function CodeEditor({ value, onChange, placeholder }: CodeEditorProps) {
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

  return (
    <div
      className="relative overflow-hidden rounded-md border border-border bg-background/60 font-mono text-[12.5px] leading-[1.7]"
      style={{ minHeight: 132 }}
    >
      <div className="pointer-events-none p-3" aria-hidden="true">
        {lines.map((ln, i) => (
          <div key={i} className="flex">
            <span className="w-9 shrink-0 select-none pr-3 text-right text-muted-foreground/50">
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
        className="absolute inset-0 resize-none whitespace-pre bg-transparent p-3 pl-12 font-mono text-[12.5px] leading-[1.7] text-transparent caret-foreground outline-none placeholder:text-muted-foreground/50"
      />
    </div>
  )
}
