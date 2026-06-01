import { Activity, List, Settings, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { APP_VERSION } from '@/lib/version'

export type NavKey = 'rules' | 'live' | 'settings'

const ITEMS: { id: NavKey; icon: typeof List; label: string }[] = [
  { id: 'rules', icon: List, label: 'Rules' },
  { id: 'live', icon: Activity, label: 'Live Network' },
  { id: 'settings', icon: Settings, label: 'Settings' },
]

export function Sidebar({ nav, setNav }: { nav: NavKey; setNav: (n: NavKey) => void }) {
  return (
    <aside className="flex w-[234px] shrink-0 flex-col border-r border-border bg-card p-3.5">
      <div className="flex items-center gap-2.5 px-2 pt-1">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg text-primary"
          style={{ background: 'hsl(145 64% 52% / 0.13)' }}
        >
          <Zap className="h-[18px] w-[18px]" />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">
            Mockify <span className="text-muted-foreground">Web</span>
          </div>
          <div className="font-mono text-[10px] text-muted-foreground">v{APP_VERSION}</div>
        </div>
      </div>

      <nav className="mt-6 flex flex-col gap-0.5">
        {ITEMS.map(({ id, icon: Icon, label }) => {
          const on = nav === id
          return (
            <button
              key={id}
              onClick={() => setNav(id)}
              aria-current={on ? 'page' : undefined}
              style={{
                background: on ? 'hsl(145 64% 52% / 0.12)' : 'transparent',
                boxShadow: on ? 'inset 0 0 0 1px hsl(145 64% 52% / 0.35)' : 'none',
              }}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium',
                on ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon
                className={cn('h-[18px] w-[18px]', on ? 'text-primary' : 'text-muted-foreground')}
              />
              <span className="flex-1 text-left">{label}</span>
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
