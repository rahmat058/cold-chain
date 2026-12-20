'use client'

import { useState, useSyncExternalStore } from 'react'
import { AnimatePresence, m, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { Icon, LinkButton } from '@/components/atoms'
import { motionDuration, motionEase, motionSpring } from '@/styles/tokens'
import { cn } from '@/utils/ClassNames.Utils'

const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'About', href: '#industries' },
]

function subscribeToScroll(onStoreChange: () => void) {
  window.addEventListener('scroll', onStoreChange, { passive: true })
  return () => window.removeEventListener('scroll', onStoreChange)
}

function getScrolledSnapshot() {
  return window.scrollY > 8
}

function getScrolledServerSnapshot() {
  return false
}

export function LandingNav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const isScrolled = useSyncExternalStore(subscribeToScroll, getScrolledSnapshot, getScrolledServerSnapshot)
  const reduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const navHeight = useTransform(scrollY, [0, 96], [64, 56])
  const smoothNavHeight = useSpring(navHeight, {
    stiffness: motionSpring.nav.stiffness,
    damping: motionSpring.nav.damping,
  })

  const closeMenu = () => setIsMenuOpen(false)

  return (
    <header className="pointer-events-none fixed top-0 right-0 left-0 z-50 w-full pt-3 sm:pt-4">
      <div className="landing-container pointer-events-none">
        <m.div
          data-motion-nav=""
          className={cn(
            'landing-nav-bar pointer-events-auto flex items-center justify-between rounded-full border px-4 shadow-card-hover backdrop-blur-xl backdrop-saturate-150 transition-colors duration-200 sm:px-6',
            isScrolled ? 'border-white/70 bg-surface/80' : 'border-white/60 bg-surface/55',
          )}
          style={reduceMotion ? undefined : { height: smoothNavHeight }}>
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
            <span className="text-xl font-extrabold tracking-tight text-text-heading">ColdChain</span>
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
            <LinkButton href="/dashboard" size="lg" className="landing-cta rounded-full">
              Get Started
            </LinkButton>
          </div>

          <button
            type="button"
            className="rounded-full p-2 text-text-secondary transition-colors duration-200 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:motion-reduce:transform-none md:hidden"
            aria-label="Toggle Menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setIsMenuOpen((open) => !open)}>
            <Icon name={isMenuOpen ? 'x' : 'menu'} size={24} strokeWidth={2} />
          </button>
        </m.div>

        <AnimatePresence initial={false}>
          {isMenuOpen ? (
            <m.div
              id="mobile-menu"
              key="mobile-menu"
              className="pointer-events-auto mt-2 overflow-hidden rounded-2xl border border-white/60 bg-surface/70 shadow-card-hover backdrop-blur-xl backdrop-saturate-150 md:hidden"
              initial={reduceMotion ? false : { height: 0, opacity: 0, y: -8 }}
              animate={{ height: 'auto', opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0, y: -8 }}
              transition={{ duration: reduceMotion ? 0 : motionDuration.short, ease: motionEase.enter }}>
              <div className="px-4 pt-3 pb-5">
                <div className="space-y-1.5">
                  {navLinks.map((link, index) => (
                    <a
                      key={link.label}
                      href={link.href}
                      onClick={closeMenu}
                      className={cn(
                        'flex min-h-11 items-center rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                        index === 0
                          ? 'bg-brand-50 text-brand-600'
                          : 'text-text-primary transition-colors duration-200 hover:bg-surface-subtle',
                      )}>
                      {link.label}
                    </a>
                  ))}
                  <div className="pt-2">
                    <LinkButton
                      href="/dashboard"
                      size="lg"
                      onClick={closeMenu}
                      className="landing-cta w-full rounded-full">
                      Get Started
                    </LinkButton>
                  </div>
                </div>
              </div>
            </m.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  )
}
