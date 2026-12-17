import { cn } from '@/utils/ClassNames.Utils'
import type { MainLayoutProps, OperationsSection } from './MainLayout.Types'

const navItems: Array<{ key: OperationsSection; label: string; icon: string }> = [
  { key: 'overview', label: 'Overview', icon: 'dashboard' },
  { key: 'trucks', label: 'Trucks', icon: 'truck' },
  { key: 'bookings', label: 'Bookings', icon: 'bookings' },
  { key: 'emergencies', label: 'Emergencies', icon: 'alerts' },
  { key: 'rescue', label: 'Rescue plans', icon: 'rescue-planner' },
  { key: 'audit', label: 'Audit log', icon: 'reports' },
]

export function MainLayout({ active, onNavigate, children }: MainLayoutProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="flex flex-row items-center gap-4 overflow-x-auto bg-navy-900 px-4 py-3 text-text-on-brand lg:flex-col lg:items-stretch lg:gap-6 lg:px-4 lg:py-6">
        <div className="flex items-center gap-2 px-2 whitespace-nowrap lg:px-2">
          <img className="size-7" src="/brand/coldchain-mark.svg" alt="" aria-hidden="true" />
          <span className="text-lg font-bold tracking-[-0.01em]">ColdChain Pro</span>
        </div>
        <nav className="flex flex-row gap-1 lg:flex-col" aria-label="Operations sections">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={cn(
                'flex w-full cursor-pointer items-center gap-2 rounded-md border-0 px-3 py-3 text-left text-md font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                active === item.key
                  ? 'bg-brand-500/26 text-text-on-brand'
                  : 'bg-transparent text-text-on-brand/78 hover:bg-brand-500/16 hover:text-text-on-brand',
              )}
              aria-current={active === item.key ? 'page' : undefined}
              onClick={() => onNavigate(item.key)}>
              <img
                className="size-[18px] brightness-0 invert"
                src={`/icons/${item.icon}.svg`}
                alt=""
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex h-[68px] items-center justify-between gap-4 border-b border-border bg-surface px-6">
          <span className="text-lg font-semibold">Operations console</span>
          <span className="text-sm text-text-secondary">Dispatcher: dispatcher-demo</span>
        </header>
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
