import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check } from 'lucide-react'

const TOAST_MS = 1600

export function Toast({ show, message }: { show: boolean; message: string }) {
  if (!show) return null
  return (
    <div className="fixed top-6 left-1/2 z-50 -translate-x-1/2">
      <div
        className="flex items-center gap-2.5 rounded-lg border border-primary/30 bg-card px-4 py-3 shadow-xl"
        style={{ animation: 'fadein .2s ease' }}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Check className="h-3.5 w-3.5" />
        </span>
        <span className="text-sm font-medium">{message}</span>
      </div>
    </div>
  )
}

/** Drives a single bottom-center toast that auto-hides after 1600ms. */
export function useToast() {
  const [toast, setToast] = useState<{ show: boolean; message: string }>({
    show: false,
    message: '',
  })
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const show = useCallback((message: string) => {
    setToast({ show: true, message })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), TOAST_MS)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return { toast, show }
}

const ToastContext = createContext<{ show: (message: string) => void } | null>(null)

/** App-wide toast: owns a single toast and exposes `show` to any descendant. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { toast, show } = useToast()
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <Toast show={toast.show} message={toast.message} />
    </ToastContext.Provider>
  )
}

/** Returns `{ show }` from the nearest `ToastProvider`. */
export function useToastContext() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToastContext must be used within a ToastProvider')
  return ctx
}
