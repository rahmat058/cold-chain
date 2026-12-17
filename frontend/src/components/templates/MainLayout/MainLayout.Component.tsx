import Link from 'next/link'
import { Icon, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { MainLayoutProps, OperationsSection } from './MainLayout.Types'

const navItems: Array<{ key: OperationsSection; label: string; icon: IconName }> = [
  { key: 'overview', label: 'Dashboard', icon: 'layout-dashboard' },
  { key: 'trucks', label: 'Trucks', icon: 'truck' },
  { key: 'bookings', label: 'Bookings', icon: 'calendar' },
  { key: 'emergencies', label: 'Emergencies', icon: 'alert-triangle' },
  { key: 'rescue', label: 'Rescue plans', icon: 'route' },
  { key: 'audit', label: 'Audit log', icon: 'clipboard' },
]

export function MainLayout({ active, onNavigate, children }: MainLayoutProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-5 bg-navy-900 px-4 py-4 text-text-on-brand lg:sticky lg:top-0 lg:h-screen lg:gap-6 lg:py-6">
        <Link href="/" className="flex items-center px-2" aria-label="ColdChain Pro home">
          <img src="/brand/coldchain-logo-white.svg" alt="ColdChain Pro" className="h-9 w-auto" />
        </Link>
        <nav
          className="flex flex-row gap-1 overflow-x-auto lg:flex-col lg:overflow-visible"
          aria-label="Operations sections">
          {navItems.map((item) => {
            const isActive = active === item.key
            return (
              <button
                key={item.key}
                type="button"
                className={cn(
                  'flex w-full cursor-pointer items-center gap-3 rounded-md border-0 px-3 py-2.5 text-left text-md font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                  isActive
                    ? 'bg-brand-600 text-text-on-brand shadow-card'
                    : 'bg-transparent text-text-on-brand/70 hover:bg-brand-500/15 hover:text-text-on-brand',
                )}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.key)}>
                <Icon name={item.icon} size={20} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
        <div className="mt-auto hidden rounded-lg bg-brand-500/10 p-4 lg:block">
          <p className="m-0 flex items-center gap-2 text-md font-medium text-text-on-brand">
            <span className="size-2 rounded-full bg-success" aria-hidden="true" />
            System Online
          </p>
          <p className="m-0 mt-1 text-sm text-text-on-brand/60">All services are running.</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
          <div className="relative w-full max-w-md flex-1">
            <label htmlFor="console-search" className="sr-only">
              Search shipments, trucks, or locations
            </label>
            <Icon
              name="search"
              size={18}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted"
            />
            <input
              id="console-search"
              type="search"
              placeholder="Search shipments, trucks, or locations..."
              className="h-10 w-full rounded-md border border-border bg-canvas pr-3 pl-10 text-md text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            />
          </div>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              aria-label="Notifications"
              className="relative inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition-colors hover:border-brand-500 hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
              <Icon name="bell" size={20} />
              <span className="absolute top-2 right-2.5 size-2 rounded-full bg-danger" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-3">
              <span
                className="inline-flex size-10 items-center justify-center rounded-full bg-brand-600 text-md font-semibold text-text-on-brand"
                aria-hidden="true">
                OP
              </span>
              <span className="hidden flex-col sm:flex">
                <span className="text-md leading-tight font-semibold text-text-primary">Operations</span>
                <span className="text-sm leading-tight text-text-secondary">Operations Team</span>
              </span>
              <Icon name="chevron-down" size={16} className="hidden text-text-secondary sm:block" />
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
