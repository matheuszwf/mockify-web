import { X } from 'lucide-react'
import { Card } from '@/components/ui/card'

interface HeroProps {
  onClose: () => void
}

/** Marketing banner at the top of the Rules screen. Dismissible (persists). */
export function Hero({ onClose }: HeroProps) {
  return (
    <Card className="relative overflow-hidden" style={{ height: 132 }}>
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'linear-gradient(hsl(156 12% 14% / 0.9) 1px, transparent 1px), linear-gradient(90deg, hsl(156 12% 14% / 0.9) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'radial-gradient(ellipse 130% 130% at 50% 25%, black 55%, transparent 95%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 130% 130% at 50% 25%, black 55%, transparent 95%)',
        }}
      />
      {/* right glow — primary green */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/[0.16] blur-3xl" />
      {/* left glow — cool teal */}
      <div
        className="pointer-events-none absolute -bottom-32 -left-10 h-64 w-64 rounded-full blur-3xl"
        style={{ background: 'rgba(45, 212, 191, 0.13)' }}
      />
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onClose}
        className="absolute right-3 top-3 z-10 cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="relative flex h-full flex-col justify-center px-6">
        <h1 className="text-[30px] font-semibold leading-[1.08] tracking-tight">
          Intercept any request.{' '}
          <span className="text-muted-foreground">Return whatever you want.</span>
        </h1>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
          Mockify sits between your browser and the network. Define rules to fake responses or
          rewrite requests — and build your frontend without touching the backend.
        </p>
      </div>
    </Card>
  )
}
