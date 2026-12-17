'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Icon, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { MainLayoutProps, OperationsSection } from './MainLayout.Types'

const navItems: Array<{ key: OperationsSection; label: string; href: string; icon: IconName }> = [
  { key: 'overview', label: 'Dashboard', href: '/dashboard', icon: 'home' },
  { key: 'trucks', label: 'Trucks', href: '/trucks', icon: 'truck' },
  { key: 'bookings', label: 'Bookings', href: '/bookings', icon: 'box' },
  { key: 'emergencies', label: 'Emergencies', href: '/emergencies', icon: 'alert-triangle' },
  { key: 'rescue', label: 'Rescue Operations', href: '/rescue-plans', icon: 'shield-plus' },
  { key: 'audit', label: 'Audit log', href: '/audit-logs', icon: 'reports' },
]

export function MainLayout({ active, alertCount = 0, children }: MainLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-canvas font-sans text-text-primary antialiased">
      <div
        className={cn(
          'fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden',
          isSidebarOpen ? 'block' : 'hidden',
        )}
        aria-hidden="true"
        onClick={() => setIsSidebarOpen(false)}
      />

      <aside
        id="sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[250px] shrink-0 -translate-x-full flex-col bg-navy-900 text-white transition-transform duration-300 ease-in-out lg:static lg:translate-x-0',
          isSidebarOpen && 'translate-x-0',
        )}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 px-6">
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none" aria-label="ColdChain Pro home">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 40 40"
              className="h-8 w-8 shrink-0"
              fill="none"
              aria-hidden="true">
              <g stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="20" y1="5" x2="20" y2="35" />
                <line x1="7.01" y1="12.5" x2="32.99" y2="27.5" />
                <line x1="32.99" y1="12.5" x2="7.01" y2="27.5" />
                <polyline points="15.8,9.8 20,14 24.2,9.8" />
                <polyline points="15.8,30.2 20,26 24.2,30.2" />
                <polyline points="9.4,17.8 14,16 12.2,11.4" />
                <polyline points="27.8,28.6 26,24 30.6,22.2" />
                <polyline points="27.8,11.4 26,16 30.6,17.8" />
                <polyline points="9.4,22.2 14,24 12.2,28.6" />
              </g>
            </svg>
            <span className="text-lg font-bold tracking-tight text-white">ColdChain</span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:hidden"
            aria-label="Close sidebar"
            onClick={() => setIsSidebarOpen(false)}>
            <Icon name="x" size={20} strokeWidth={2} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const isActive = active === item.key
            const showBadge = item.key === 'emergencies' && alertCount > 0
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                  isActive
                    ? 'bg-gradient-to-r from-brand-500 to-brand-450 text-white shadow-nav-active'
                    : 'text-slate-400 transition-colors hover:bg-white/5 hover:text-white',
                  showBadge && 'justify-between',
                )}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setIsSidebarOpen(false)}>
                <span className="flex items-center gap-3">
                  <Icon name={item.icon} size={20} strokeWidth={isActive ? 1.9 : 1.8} />
                  <span>{item.label}</span>
                </span>
                {showBadge ? (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent-red px-1.5 text-2xs font-semibold text-white">
                    {alertCount}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>

        <div className="shrink-0 p-4">
          <div className="rounded-xl border border-white/5 bg-navy-800 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="dot-online h-2.5 w-2.5 shrink-0 rounded-full bg-accent-online" aria-hidden="true" />
              <span className="text-xs font-semibold text-accent-online">System Online</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">All services are running.</p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6">
          <div className="flex max-w-md flex-1 items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:hidden"
              aria-label="Open sidebar"
              aria-expanded={isSidebarOpen}
              aria-controls="sidebar"
              onClick={() => setIsSidebarOpen(true)}>
              <Icon name="menu" size={20} strokeWidth={2} />
            </button>

            <div className="relative w-full max-w-80">
              <label htmlFor="console-search" className="sr-only">
                Search shipments, trucks, or locations
              </label>
              <Icon
                name="search"
                size={16}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              />
              <input
                id="console-search"
                type="search"
                placeholder="Search shipments, trucks, or locations..."
                className="w-full rounded-lg border border-slate-200 bg-surface-subtle py-2 pr-4 pl-9 text-sm text-slate-700 transition-all placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
              />
            </div>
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

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
