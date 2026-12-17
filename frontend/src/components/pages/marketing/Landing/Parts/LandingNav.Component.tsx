import Link from 'next/link'
import { LinkButton } from '@/components/atoms'

const navLinks = [
  { label: 'Home', href: '#top' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Industries', href: '#industries' },
  { label: 'Contact', href: '#contact' },
]

export function LandingNav() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center" aria-label="ColdChain Pro home">
          <img src="/brand/coldchain-logo.svg" alt="ColdChain Pro" className="h-10 w-auto" />
        </Link>
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary navigation">
          {navLinks.map((link, index) => (
            <a
              key={link.label}
              href={link.href}
              aria-current={index === 0 ? 'page' : undefined}
              className={
                index === 0
                  ? 'text-md font-semibold text-brand-600'
                  : 'text-md font-medium text-text-secondary transition-colors hover:text-text-primary'
              }>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <LinkButton href="/dashboard" variant="secondary" className="hidden sm:inline-flex">
            Sign In
          </LinkButton>
          <LinkButton href="/dashboard">Get Started</LinkButton>
        </div>
      </div>
    </header>
  )
}
