'use client'

import { useState } from 'react'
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
    <header className="sticky top-0 z-50 w-full border-b border-border bg-surface/95 backdrop-blur-md">
      <div className="landing-container">
        <div className="landing-nav-bar flex items-center justify-between">
          <a
            href="#home"
            aria-label="ColdChain home"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500">
            <img
              src="/brand/coldchain-mark.svg"
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0"
              decoding="async"
            />
            <span className="flex flex-col leading-tight">
              <span className="text-xl font-extrabold tracking-tight text-text-heading">ColdChain</span>
              <span className="text-xs font-normal text-text-secondary">Safe Cargo. Healthy Tomorrow.</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main Navigation">
            {navLinks.map((link, index) => (
              <a
                key={link.label}
                href={link.href}
                className={cn(
                  'landing-link inline-flex min-h-11 items-center text-sm font-semibold focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500',
                  index === 0 ? 'text-brand-600' : 'text-text-secondary',
                )}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center sm:flex">
            <LinkButton href="/dashboard" size="lg" className="landing-cta">
              Get Started
            </LinkButton>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-text-secondary transition-colors duration-200 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:motion-reduce:transform-none md:hidden"
            aria-label="Toggle Menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setIsMenuOpen((open) => !open)}>
            <Icon name={isMenuOpen ? 'x' : 'menu'} size={24} strokeWidth={2} />
          </button>
        </div>
      </div>

      {isMenuOpen ? (
        <div id="mobile-menu" className="landing-menu border-t border-border bg-surface px-4 pt-3 pb-5 md:hidden">
          <div className="space-y-1.5">
            {navLinks.map((link, index) => (
              <a
                key={link.label}
                href={link.href}
                onClick={closeMenu}
                className={cn(
                  'flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                  index === 0
                    ? 'bg-brand-50 text-brand-600'
                    : 'text-text-primary transition-colors duration-200 hover:bg-surface-subtle',
                )}>
                {link.label}
              </a>
            ))}
            <div className="pt-2">
              <LinkButton href="/dashboard" size="lg" onClick={closeMenu} className="landing-cta w-full">
                Get Started
              </LinkButton>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  )
}
