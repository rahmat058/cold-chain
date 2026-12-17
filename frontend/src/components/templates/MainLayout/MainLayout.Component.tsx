'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Icon, type IconName } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { MainLayoutProps, OperationsSection } from './MainLayout.Types'

const navItems: Array<{ key: OperationsSection; label: string; icon: IconName }> = [
  { key: 'overview', label: 'Dashboard', icon: 'home' },
  { key: 'trucks', label: 'Trucks', icon: 'truck' },
  { key: 'bookings', label: 'Bookings', icon: 'box' },
  { key: 'emergencies', label: 'Emergencies', icon: 'alert-triangle' },
  { key: 'rescue', label: 'Rescue plans', icon: 'shield-plus' },
  { key: 'audit', label: 'Audit log', icon: 'reports' },
]

export function MainLayout({ active, onNavigate, alertCount = 0, children }: MainLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const handleNavigate = (section: OperationsSection) => {
    onNavigate(section)
    setIsSidebarOpen(false)
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-[256px_minmax(0,1fr)]">
      <div
        className={cn(
          'fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden',
          isSidebarOpen ? 'block' : 'hidden',
        )}
        aria-hidden="true"
        onClick={() => setIsSidebarOpen(false)}
      />

      <aside
        id="sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-navy-900 text-text-on-brand transition-transform duration-300 ease-in-out lg:static lg:translate-x-0',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 px-6">
          <Link
            href="/"
            className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            aria-label="ColdChain Pro home">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 40 40"
              className="size-8 shrink-0"
              fill="none"
              aria-hidden="true">
              <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
            <span className="text-lg font-bold tracking-tight text-text-on-brand">ColdChain</span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-text-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:hidden"
            aria-label="Close sidebar"
            onClick={() => setIsSidebarOpen(false)}>
            <Icon name="x" size={20} strokeWidth={2} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-5" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const isActive = active === item.key
            const showBadge = item.key === 'emergencies' && alertCount > 0
            return (
              <button
                key={item.key}
                type="button"
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border-0 px-3 py-2.5 text-left text-md font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                  isActive
                    ? 'bg-gradient-to-r from-brand-500 to-brand-450 text-text-on-brand shadow-card'
                    : 'bg-transparent text-slate-400 hover:bg-white/5 hover:text-text-on-brand',
                )}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavigate(item.key)}>
                <span className="flex items-center gap-3">
                  <Icon name={item.icon} size={20} strokeWidth={1.8} />
                  <span>{item.label}</span>
                </span>
                {showBadge ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-red px-1 text-xs font-semibold text-text-on-brand">
                    {alertCount}
                  </span>
                ) : null}
              </button>
            )
          })}
        </nav>

        <div className="shrink-0 p-4">
          <div className="rounded-xl border border-white/5 bg-navy-800 p-4">
            <div className="flex items-center gap-2">
              <span
                className="size-2 shrink-0 animate-pulse rounded-full bg-accent-online motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-accent-online">System Online</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">All services are running.</p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/80 bg-surface px-4 sm:px-6">
          <div className="flex max-w-md flex-1 items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-text-secondary hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:hidden"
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
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted"
              />
              <input
                id="console-search"
                type="search"
                placeholder="Search shipments, trucks, or locations..."
                className="w-full rounded-lg border border-border bg-surface-subtle py-2 pr-4 pl-9 text-md text-slate-700 transition-all placeholder:text-slate-400 focus-visible:border-brand-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-text-secondary transition-colors hover:bg-slate-100 hover:text-text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
              <Icon name="bell" size={20} strokeWidth={1.8} />
              {alertCount > 0 ? (
                <span className="absolute top-1 right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-red px-1 text-xs font-bold text-text-on-brand ring-2 ring-surface">
                  {alertCount}
                </span>
              ) : null}
            </button>

            <div className="hidden h-6 w-px bg-border sm:block" />

            <div className="flex items-center gap-3 rounded-lg p-1 pr-2" aria-label="Signed in as Operations Team">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-md font-semibold text-text-on-brand">
                O
              </span>
              <span className="hidden text-md font-medium text-slate-700 sm:inline">Operations Team</span>
              <Icon name="chevron-down" size={16} className="hidden text-text-muted sm:inline" />
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
