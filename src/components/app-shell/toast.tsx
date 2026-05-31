import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AlertTriangle, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

const TOAST_MS = 1600

/** Visual tone of a toast: confirmation vs. warning. */
export type ToastTone = 'success' | 'warning'

const TONE: Record<ToastTone, { border: string; icon: string; Icon: typeof Check }> = {
  success: { border: 'border-primary/30', icon: 'bg-primary/15 text-primary', Icon: Check },
  warning: {
    border: 'border-amber-500/40',
    icon: 'bg-amber-500/15 text-amber-400',
    Icon: AlertTriangle,
  },
}

export function Toast({
  show,
  message,
  tone = 'success',
}: {
  show: boolean
  message: string
  tone?: ToastTone
}) {
  if (!show) return null
  const { border, icon, Icon } = TONE[tone]
  return (
    <div className="fixed top-6 left-1/2 z-50 -translate-x-1/2">
      <div
        className={cn('flex items-center gap-2.5 rounded-lg border bg-card px-4 py-3 shadow-xl', border)}
        style={{ animation: 'fadein .2s ease' }}
      >
        <span className={cn('flex h-6 w-6 items-center justify-center rounded-full', icon)}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-sm font-medium">{message}</span>
      </div>
    </div>
  )
}

/** Drives a single top-center toast that auto-hides after 1600ms. */
export function useToast() {
  const [toast, setToast] = useState<{ show: boolean; message: string; tone: ToastTone }>({
    show: false,
    message: '',
    tone: 'success',
  })
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const show = useCallback((message: string, tone: ToastTone = 'success') => {
    setToast({ show: true, message, tone })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), TOAST_MS)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return { toast, show }
}

const ToastContext = createContext<{
  show: (message: string, tone?: ToastTone) => void
} | null>(null)

/** App-wide toast: owns a single toast and exposes `show` to any descendant. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { toast, show } = useToast()
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <Toast show={toast.show} message={toast.message} tone={toast.tone} />
    </ToastContext.Provider>
  )
}

/** Returns `{ show }` from the nearest `ToastProvider`. */
export function useToastContext() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToastContext must be used within a ToastProvider')
  return ctx
}
