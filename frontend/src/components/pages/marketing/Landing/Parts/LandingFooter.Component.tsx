import { LinkButton } from '@/components/atoms'

export function LandingFooter() {
  return (
    <footer id="contact" className="bg-navy-900 text-text-on-brand">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-12">
          <div className="flex flex-col gap-2">
            <img src="/brand/coldchain-logo-white.svg" alt="ColdChain Pro" className="h-10 w-auto" />
            <p className="m-0 text-sm text-text-on-brand/65">Your cold chain, our priority.</p>
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-xxl leading-tight font-bold text-text-on-brand">
              Ready to optimize your cold chain?
            </h2>
            <p className="m-0 text-md text-text-on-brand/70">
              Join leading businesses that trust us for reliable, real-time cold-chain logistics.
            </p>
          </div>
          <LinkButton href="/dashboard" size="lg">
            Get Started Now
          </LinkButton>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-text-on-brand/10 pt-6 sm:flex-row sm:items-center">
          <p className="m-0 text-sm text-text-on-brand/55">© 2026 ColdChain Pro. All rights reserved.</p>
          <nav className="flex items-center gap-6 text-sm text-text-on-brand/65" aria-label="Legal">
            <a href="#contact" className="transition-colors hover:text-text-on-brand">
              Privacy
            </a>
            <a href="#contact" className="transition-colors hover:text-text-on-brand">
              Terms
            </a>
            <a href="#contact" className="transition-colors hover:text-text-on-brand">
              Contact
            </a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
