import { LinkButton } from '@/components/atoms'

const footerLinks = [
  { label: 'Privacy', href: '#home' },
  { label: 'Terms', href: '#home' },
  { label: 'Contact', href: '#contact' },
]

const photoCredits = [
  { label: 'Julia Taubitz', href: 'https://unsplash.com/@justmejuliee' },
  { label: 'Josh Hild', href: 'https://unsplash.com/@joshhild' },
  { label: 'Luba Glazunova', href: 'https://unsplash.com/@l_glazunova' },
]

export function LandingFooter() {
  return (
    <footer id="contact" className="bg-brand-600 text-text-on-brand">
      <div className="landing-container py-16 sm:py-20">
        <div className="grid gap-x-8 gap-y-8 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-7">
            <h2 className="min-w-0 text-3xl font-extrabold tracking-tight text-balance break-words text-text-on-brand sm:text-4xl lg:text-5xl">
              Ready to optimize your cold chain?
            </h2>
            <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-pretty text-text-on-brand sm:text-lg">
              Join leading businesses that trust us for reliable, real-time cold-chain logistics.
            </p>
          </div>
          <div className="lg:col-span-5 lg:flex lg:justify-end">
            <LinkButton
              href="/dashboard"
              variant="secondary"
              size="lg"
              className="landing-secondary focus-visible:outline-text-on-brand">
              Get Started
            </LinkButton>
          </div>
        </div>

        <div className="mt-14 grid gap-x-8 gap-y-8 border-t border-text-on-brand/20 pt-8 md:grid-cols-12 md:items-start">
          <div className="flex items-center gap-3 md:col-span-5">
            <img
              src="/brand/coldchain-mark.svg"
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 brightness-0 invert"
              decoding="async"
            />
            <div>
              <p className="text-xl font-extrabold tracking-tight text-text-on-brand">ColdChain Pro</p>
              <p className="mt-0.5 text-sm text-text-on-brand">Your cold chain, our priority.</p>
            </div>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 md:col-span-3">
            {footerLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-sm text-sm font-normal text-text-on-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-on-brand">
                {link.label}
              </a>
            ))}
          </nav>

          <p data-credits="true" className="text-xs leading-relaxed text-pretty text-text-on-brand md:col-span-4">
            Photographs:{' '}
            {photoCredits.map((credit, index) => (
              <span key={credit.label}>
                {index > 0 ? ', ' : ''}
                <a
                  href={credit.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-sm underline decoration-text-on-brand/60 underline-offset-2 hover:decoration-text-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-on-brand">
                  {credit.label}
                </a>
              </span>
            ))}{' '}
            on Unsplash.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-text-on-brand/20 pt-6 text-xs text-text-on-brand sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ColdChain Pro. All rights reserved.</p>
          <p>Safe Cargo. Healthy Tomorrow.</p>
        </div>
      </div>
    </footer>
  )
}
