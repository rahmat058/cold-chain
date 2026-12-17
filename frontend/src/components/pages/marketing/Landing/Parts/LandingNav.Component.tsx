'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Icon, LinkButton } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'

const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'About', href: '#industries' },
]

export function LandingNav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const closeMenu = () => setIsMenuOpen(false)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-surface/95 backdrop-blur-md">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            aria-label="ColdChain home">
            <img src="/brand/coldchain-mark.svg" alt="" aria-hidden="true" className="size-10 shrink-0" />
            <span className="flex flex-col leading-tight">
              <span className="text-xl font-bold tracking-tight text-text-heading">ColdChain</span>
              <span className="text-xs font-medium tracking-tight text-slate-400">Safe Cargo. Healthy Tomorrow.</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main Navigation">
            {navLinks.map((link, index) => (
              <a
                key={link.label}
                href={link.href}
                className={cn(
                  'text-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                  index === 0 ? 'font-semibold text-brand-600' : 'font-medium text-text-secondary hover:text-brand-600',
                )}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center sm:flex">
            <LinkButton
              href="/dashboard"
              className="rounded-lg px-6 text-md shadow-md shadow-brand-500/25 transition-all hover:-translate-y-0.5 motion-reduce:transform-none">
              Get Started
            </LinkButton>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-text-secondary hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 md:hidden"
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setIsMenuOpen((open) => !open)}>
            <Icon name={isMenuOpen ? 'x' : 'menu'} size={24} strokeWidth={2} />
          </button>
        </div>
      </div>

      {isMenuOpen ? (
        <div
          id="mobile-menu"
          className="flex flex-col gap-2 border-t border-border bg-surface px-4 pt-3 pb-5 md:hidden">
          {navLinks.map((link, index) => (
            <a
              key={link.label}
              href={link.href}
              onClick={closeMenu}
              className={cn(
                'block rounded-lg px-3 py-2 text-md transition-colors',
                index === 0
                  ? 'bg-blue-50 font-semibold text-brand-600'
                  : 'font-medium text-slate-700 hover:bg-slate-50',
              )}>
              {link.label}
            </a>
          ))}
          <div className="pt-2">
            <LinkButton href="/dashboard" onClick={closeMenu} className="w-full rounded-lg">
              Get Started
            </LinkButton>
          </div>
        </div>
      ) : null}
    </header>
  )
}
