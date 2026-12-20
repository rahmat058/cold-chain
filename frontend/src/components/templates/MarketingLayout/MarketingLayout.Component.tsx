'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Lenis from 'lenis/react'
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { Icon, LinkButton } from '@/components/atoms'
import { Reveal, RevealItem } from '@/components/molecules'
import { motionDuration, motionEase, motionSpring } from '@/styles/tokens'
import { cn } from '@/utils/ClassNames.Utils'
import type { MarketingLayoutProps } from './MarketingLayout.Types'

const navLinks = [
  { label: 'Home', hash: '#home' },
  { label: 'Features', hash: '#features' },
  { label: 'How It Works', hash: '#how-it-works' },
  { label: 'About', hash: '#industries' },
]

const footerLinks = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Contact', href: '/contact' },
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

export function MarketingLayout({ children, isLanding = false }: MarketingLayoutProps) {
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
  const navHref = (hash: string) => (isLanding ? hash : `/${hash}`)

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Lenis
          root
          options={{
            lerp: reduceMotion ? 1 : 0.1,
            smoothWheel: !reduceMotion,
            anchors: { offset: -96 },
          }}>
          <div className="min-h-screen overflow-x-clip bg-surface font-sans text-base text-text-primary antialiased">
            <header className="pointer-events-none fixed top-0 right-0 left-0 z-50 w-full pt-3 sm:pt-4">
              <div className="landing-container pointer-events-none">
                <m.div
                  data-motion-nav=""
                  className={cn(
                    'landing-nav-bar pointer-events-auto flex items-center justify-between rounded-full border px-4 shadow-card-hover backdrop-blur-xl backdrop-saturate-150 transition-colors duration-200 sm:px-6',
                    isScrolled ? 'border-white/70 bg-surface/80' : 'border-white/60 bg-surface/55',
                  )}
                  style={reduceMotion ? undefined : { height: smoothNavHeight }}>
                  <Link
                    href={isLanding ? '#home' : '/'}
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
                  </Link>

                  <nav className="hidden items-center gap-8 md:flex" aria-label="Main Navigation">
                    {navLinks.map((link, index) => {
                      const isActive = isLanding && index === 0
                      return (
                        <Link
                          key={link.label}
                          href={navHref(link.hash)}
                          aria-current={isActive ? 'page' : undefined}
                          className={cn(
                            'landing-link inline-flex min-h-11 items-center text-sm font-semibold focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500',
                            isActive ? 'text-brand-600' : 'text-text-secondary',
                          )}>
                          {link.label}
                        </Link>
                      )
                    })}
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
                          {navLinks.map((link, index) => {
                            const isActive = isLanding && index === 0
                            return (
                              <Link
                                key={link.label}
                                href={navHref(link.hash)}
                                onClick={closeMenu}
                                aria-current={isActive ? 'page' : undefined}
                                className={cn(
                                  'flex min-h-11 items-center rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
                                  isActive
                                    ? 'bg-brand-50 text-brand-600'
                                    : 'text-text-primary transition-colors duration-200 hover:bg-surface-subtle',
                                )}>
                                {link.label}
                              </Link>
                            )
                          })}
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

            <main id="main">{children}</main>

            <footer className="bg-navy-950 text-text-on-brand">
              <div className="landing-container py-16 sm:py-20">
                <Reveal className="grid gap-x-8 gap-y-8 lg:grid-cols-12 lg:items-center" stagger={0.07}>
                  <RevealItem className="min-w-0 lg:col-span-7">
                    <h2 className="min-w-0 text-3xl font-extrabold tracking-tight text-balance break-words text-text-on-brand sm:text-4xl lg:text-5xl">
                      Ready to optimize your cold chain?
                    </h2>
                    <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-pretty text-brand-100 sm:text-lg">
                      Join leading businesses that trust us for reliable, real-time cold-chain logistics.
                    </p>
                  </RevealItem>
                  <RevealItem className="lg:col-span-5 lg:flex lg:justify-end">
                    <LinkButton href="/dashboard" size="lg" className="landing-cta rounded-full">
                      Get Started
                    </LinkButton>
                  </RevealItem>
                </Reveal>

                <Reveal
                  className="mt-14 grid gap-x-8 gap-y-8 border-t border-brand-100/10 pt-8 md:grid-cols-12 md:items-start"
                  stagger={0.05}>
                  <RevealItem className="flex items-center gap-3 md:col-span-5">
                    <img
                      src="/brand/coldchain-mark.svg"
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0"
                      decoding="async"
                    />
                    <div>
                      <p className="text-xl font-extrabold tracking-tight text-text-on-brand">ColdChain Pro</p>
                      <p className="mt-0.5 text-sm text-brand-200">Your cold chain, our priority.</p>
                    </div>
                  </RevealItem>

                  <RevealItem
                    as="nav"
                    aria-label="Footer"
                    className="flex flex-wrap items-center gap-x-6 md:col-span-3">
                    {footerLinks.map((link) => (
                      <Link
                        key={link.label}
                        href={link.href}
                        className="inline-flex min-h-11 items-center rounded-sm text-sm font-normal text-brand-100 transition-colors duration-200 hover:text-text-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-200">
                        {link.label}
                      </Link>
                    ))}
                  </RevealItem>

                  <RevealItem
                    as="div"
                    className="text-right text-xs leading-relaxed text-pretty text-brand-200 md:col-span-4">
                    <p>
                      Real-time visibility, smart slot allocation, and emergency rescue planning for every cold-chain
                      shipment.
                    </p>
                  </RevealItem>
                </Reveal>

                <div className="mt-8 flex flex-col gap-2 border-t border-brand-100/10 pt-6 text-xs text-brand-200 sm:flex-row sm:items-center sm:justify-between">
                  <p>© 2026 ColdChain Pro. All rights reserved.</p>
                  <p>Safe Cargo. Healthy Tomorrow.</p>
                </div>
              </div>
            </footer>
          </div>
        </Lenis>
      </MotionConfig>
    </LazyMotion>
  )
}
