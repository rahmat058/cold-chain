import { LinkButton } from '@/components/atoms'

const footerLinks = [
  { label: 'Privacy', href: '#home' },
  { label: 'Terms', href: '#home' },
  { label: 'Contact', href: '#contact' },
]

export function LandingFooter() {
  return (
    <footer id="contact" className="bg-navy-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="flex shrink-0 items-center gap-3.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 40 40"
              className="h-10 w-10 shrink-0"
              fill="none"
              aria-hidden="true">
              <defs>
                <linearGradient id="footerLogoGrad" x1="5" y1="5" x2="35" y2="35" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#2B7FFF" />
                </linearGradient>
                <filter id="footerSnowGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#38BDF8" floodOpacity="0.35" />
                </filter>
              </defs>
              <g
                filter="url(#footerSnowGlow)"
                stroke="url(#footerLogoGrad)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round">
                <line x1="20" y1="5" x2="20" y2="35" />
                <line x1="7.01" y1="12.5" x2="32.99" y2="27.5" />
                <line x1="32.99" y1="12.5" x2="7.01" y2="27.5" />
                <polyline points="16,9.5 20,13.5 24,9.5" />
                <polyline points="16,30.5 20,26.5 24,30.5" />
                <polyline points="9.2,17.8 13.8,16 12,11.4" />
                <polyline points="28,28.6 26.2,24 30.8,22.2" />
                <polyline points="28,11.4 26.2,16 30.8,17.8" />
                <polyline points="9.2,22.2 13.8,24 12,28.6" />
                <polygon
                  points="20,16.25 23.25,18.125 23.25,21.875 20,23.75 16.75,21.875 16.75,18.125"
                  fill="#38BDF8"
                  fillOpacity="0.45"
                />
              </g>
            </svg>
            <div>
              <p className="m-0 text-xl leading-tight font-bold tracking-tight text-white">ColdChain Pro</p>
              <p className="mt-0.5 text-xs text-slate-400">Your cold chain, our priority.</p>
            </div>
          </div>

          <div className="max-w-md">
            <h2 className="text-lg leading-snug font-bold text-white sm:text-xl">Ready to optimize your cold chain?</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              Join leading businesses that trust us for reliable, real-time cold-chain logistics.
            </p>
          </div>

          <div className="shrink-0">
            <LinkButton
              href="/dashboard"
              size="default"
              className="shadow-md shadow-blue-600/30 hover:-translate-y-0.5 motion-reduce:transform-none">
              Get Started
            </LinkButton>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 ColdChain Pro. All rights reserved.</p>
          <nav aria-label="Footer" className="flex items-center gap-6">
            {footerLinks.map((link) => (
              <a key={link.label} href={link.href} className="transition-colors hover:text-white">
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
