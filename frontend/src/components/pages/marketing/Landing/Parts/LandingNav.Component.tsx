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
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[76px] items-center justify-between">
          <a href="#home" className="group flex items-center gap-2.5 focus:outline-none">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:rotate-12"
              fill="none"
              aria-hidden="true">
              <defs>
                <linearGradient id="landingLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2B7FFF" />
                  <stop offset="100%" stopColor="#1456D9" />
                </linearGradient>
                <filter id="landingLogoShadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#1665FF" floodOpacity="0.28" />
                </filter>
              </defs>
              <g
                filter="url(#landingLogoShadow)"
                stroke="url(#landingLogoGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round">
                <line x1="24" y1="6" x2="24" y2="42" />
                <line x1="8.41" y1="15" x2="39.59" y2="33" />
                <line x1="39.59" y1="15" x2="8.41" y2="33" />
                <polyline points="19,11.5 24,16.5 29,11.5" />
                <polyline points="19,36.5 24,31.5 29,36.5" />
                <polyline points="11.2,21.5 16.5,19.4 14.4,14.1" />
                <polyline points="33.6,33.9 31.5,28.6 36.8,26.5" />
                <polyline points="33.6,14.1 31.5,19.4 36.8,21.5" />
                <polyline points="11.2,26.5 16.5,28.6 14.4,33.9" />
              </g>
              <polygon
                points="24,19.5 27.9,21.75 27.9,26.25 24,28.5 20.1,26.25 20.1,21.75"
                fill="#EFF6FF"
                stroke="url(#landingLogoGrad)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="flex flex-col leading-tight">
              <span className="text-xl font-bold tracking-tight text-text-heading">ColdChain</span>
              <span className="text-2xs font-medium tracking-tight text-slate-400">Safe Cargo. Healthy Tomorrow.</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main Navigation">
            {navLinks.map((link, index) => (
              <a
                key={link.label}
                href={link.href}
                className={cn(
                  'text-sm transition-colors',
                  index === 0 ? 'font-semibold text-brand-600' : 'font-medium text-slate-600 hover:text-brand-600',
                )}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center sm:flex">
            <LinkButton
              href="/dashboard"
              size="default"
              className="shadow-md shadow-blue-500/25 hover:-translate-y-0.5 motion-reduce:transform-none">
              Get Started
            </LinkButton>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 md:hidden"
            aria-label="Toggle Menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            onClick={() => setIsMenuOpen((open) => !open)}>
            <Icon name={isMenuOpen ? 'x' : 'menu'} size={24} strokeWidth={2} />
          </button>
        </div>
      </div>

      {isMenuOpen ? (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white px-4 pt-3 pb-5 md:hidden">
          <div className="space-y-2">
            {navLinks.map((link, index) => (
              <a
                key={link.label}
                href={link.href}
                onClick={closeMenu}
                className={cn(
                  'block rounded-lg px-3 py-2 text-sm',
                  index === 0
                    ? 'bg-blue-50 font-semibold text-brand-600'
                    : 'font-medium text-slate-700 hover:bg-slate-50',
                )}>
                {link.label}
              </a>
            ))}
            <div className="pt-2">
              <LinkButton
                href="/dashboard"
                size="default"
                onClick={closeMenu}
                className="w-full px-4 shadow-sm shadow-blue-500/25">
                Get Started
              </LinkButton>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  )
}
