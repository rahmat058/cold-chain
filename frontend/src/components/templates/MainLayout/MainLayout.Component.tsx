'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Button, Icon, Tooltip, TooltipContent, TooltipTrigger, type IconName } from '@/components/atoms'
import { useAlertCount } from '@/hooks/useAlertCount'
import { useCommandPalette } from '@/hooks/useCommandPalette'
import { useSidebarLayout } from '@/hooks/useSidebarLayout'
import { cn } from '@/utils/ClassNames.Utils'
import type { MainLayoutProps, OperationsSection } from './MainLayout.Types'

const navItems: Array<{ key: OperationsSection; label: string; href: string; icon: IconName }> = [
  { key: 'overview', label: 'Dashboard', href: '/dashboard', icon: 'home' },
  { key: 'trucks', label: 'Trucks', href: '/trucks', icon: 'truck' },
  { key: 'bookings', label: 'Bookings', href: '/bookings', icon: 'box' },
  { key: 'emergencies', label: 'Emergencies', href: '/emergencies', icon: 'alert-triangle' },
  { key: 'rescue', label: 'Rescue Operations', href: '/rescue-plans', icon: 'shield-plus' },
  { key: 'simulations', label: 'Load Tests', href: '/simulations', icon: 'zap' },
  { key: 'audit', label: 'Audit log', href: '/audit-logs', icon: 'reports' },
]

function getSearchShortcutLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl K'
  const platform = navigator.platform || navigator.userAgent || ''
  return /Mac|iPhone|iPad|iPod/i.test(platform) ? '⌘K' : 'Ctrl K'
}

const subscribeToPlatform = () => () => undefined

export function MainLayout({ active, children }: MainLayoutProps) {
  const alertCount = useAlertCount()
  const { openPalette } = useCommandPalette()
  const shortcutLabel = useSyncExternalStore(subscribeToPlatform, getSearchShortcutLabel, () => 'Ctrl K')
  const { isMobileSidebarOpen, isSidebarCollapsed, openMobileSidebar, closeMobileSidebar, toggleSidebarCollapsed } =
    useSidebarLayout()

  return (
    <div className="flex h-screen overflow-hidden bg-canvas font-sans text-text-primary antialiased">
      <div
        className={cn(
          'fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden',
          isMobileSidebarOpen ? 'block' : 'hidden',
        )}
        aria-hidden="true"
        onClick={closeMobileSidebar}
      />

      <aside
        id="sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex h-screen w-[250px] shrink-0 flex-col border-r border-border bg-surface text-text-primary transition-all duration-300 ease-in-out lg:static lg:translate-x-0',
          isSidebarCollapsed && 'lg:w-[76px]',
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}>
        <div
          className={cn(
            'flex h-16 shrink-0 items-center justify-between border-b border-border px-6',
            isSidebarCollapsed && 'lg:justify-center lg:px-0',
          )}>
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none" aria-label="ColdChain Pro home">
            <Icon name="snowflake" size={30} strokeWidth={2.2} className="text-brand-600" />
            <span
              className={cn('text-lg font-bold tracking-tight text-text-heading', isSidebarCollapsed && 'lg:sr-only')}>
              ColdChain
            </span>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 shrink-0 p-0 text-slate-600 lg:hidden"
            aria-label="Close sidebar"
            onClick={closeMobileSidebar}>
            <Icon name="x" size={18} strokeWidth={2} />
          </Button>
        </div>

        <nav
          className={cn(
            'custom-scroll flex-1 space-y-1.5 overflow-y-auto py-5',
            isSidebarCollapsed ? 'px-3.5 lg:px-3' : 'px-3.5',
          )}
          aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const isActive = active === item.key
            const showBadge = item.key === 'emergencies' && alertCount > 0
            return (
              <Tooltip key={item.key}>
                <TooltipTrigger
                  render={
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                        isActive
                          ? 'bg-brand-50 text-brand-700 shadow-soft ring-1 ring-brand-100'
                          : 'text-slate-600 transition-colors hover:bg-slate-50 hover:text-text-primary',
                        isSidebarCollapsed && 'lg:justify-center lg:px-2.5',
                      )}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={closeMobileSidebar}>
                      <span className={cn('flex items-center gap-3', isSidebarCollapsed && 'lg:gap-0')}>
                        <Icon
                          name={item.icon}
                          size={20}
                          strokeWidth={isActive ? 1.9 : 1.8}
                          className={isActive ? 'text-brand-600' : undefined}
                        />
                        <span className={cn(isSidebarCollapsed && 'lg:sr-only')}>{item.label}</span>
                      </span>
                      {showBadge ? (
                        <span
                          className={cn(
                            'ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent-red px-1.5 text-2xs font-semibold text-white',
                            isSidebarCollapsed && 'lg:hidden',
                          )}>
                          {alertCount}
                        </span>
                      ) : null}
                    </Link>
                  }
                />
                {isSidebarCollapsed ? (
                  <TooltipContent side="right" align="center">
                    {item.label}
                  </TooltipContent>
                ) : null}
              </Tooltip>
            )
          })}
        </nav>

        <div className={cn('shrink-0 p-4', isSidebarCollapsed && 'lg:px-3')}>
          <div
            className={cn(
              'rounded-xl border border-border bg-surface p-3.5 shadow-soft',
              isSidebarCollapsed && 'lg:flex lg:justify-center lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none',
            )}>
            <div className="flex items-center gap-2.5">
              <span className="dot-online h-2.5 w-2.5 shrink-0 rounded-full bg-accent-online" aria-hidden="true" />
              <span className={cn('text-xs font-semibold text-slate-700', isSidebarCollapsed && 'lg:sr-only')}>
                System Online
              </span>
            </div>
            <p className={cn('mt-1.5 text-xs text-slate-500', isSidebarCollapsed && 'lg:hidden')}>
              All services are running.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6">
          <div className="flex max-w-md flex-1 items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:hidden"
              aria-label="Open sidebar"
              aria-expanded={isMobileSidebarOpen}
              aria-controls="sidebar"
              onClick={openMobileSidebar}>
              <Icon name="menu" size={20} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:inline-flex"
              aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!isSidebarCollapsed}
              aria-controls="sidebar"
              onClick={toggleSidebarCollapsed}>
              <Icon name={isSidebarCollapsed ? 'panel-left-open' : 'panel-left-close'} size={20} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="flex w-full max-w-80 items-center gap-2 rounded-lg border border-slate-200 bg-surface-subtle px-3 py-2 text-left text-sm text-slate-500 transition-colors hover:border-brand-200 hover:bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              aria-label="Search shipments, trucks, or locations"
              aria-keyshortcuts="Control+K Meta+K"
              aria-haspopup="dialog"
              onClick={openPalette}>
              <Icon name="search" size={16} strokeWidth={2} className="text-slate-400" />
              <span className="min-w-0 flex-1 truncate">Search shipments, trucks, or locations...</span>
              <kbd className="hidden shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-2xs font-medium text-slate-500 sm:inline">
                {shortcutLabel}
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
              <Icon name="bell" size={20} strokeWidth={1.8} />
              {alertCount > 0 ? (
                <span className="absolute top-1 right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent-red text-[10px] font-bold text-white ring-2 ring-white">
                  {alertCount}
                </span>
              ) : null}
            </button>

            <div className="hidden h-6 w-px bg-slate-200 sm:block" />

            <div className="flex items-center gap-2.5 rounded-lg p-1 pr-2" aria-label="Signed in as Operations Team">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
                O
              </span>
              <span className="hidden text-sm font-medium text-slate-700 sm:inline">Operations Team</span>
              <Icon name="chevron-down" size={16} className="hidden text-slate-400 sm:inline" />
            </div>
          </div>
        </header>

        <main className="custom-scroll min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
