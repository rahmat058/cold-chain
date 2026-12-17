import { LinkButton } from '@/components/atoms'

export function LandingFooter() {
  return (
    <footer id="contact" className="bg-navy-950 text-text-on-brand">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-8 md:flex-row md:gap-14">
          <div className="shrink-0">
            <svg viewBox="0 0 180 110" className="h-auto w-40 sm:w-48" fill="none" aria-hidden="true">
              <rect x="14" y="22" width="102" height="58" rx="6" className="stroke-blue-400" strokeWidth="2.4" />
              <path
                d="M116 38h24l18 22v20a4 4 0 0 1-4 4h-38V38z"
                className="stroke-blue-500"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M124 46h13l12 14h-25V46z" className="stroke-blue-300" strokeWidth="2" strokeLinejoin="round" />
              <line
                x1="20"
                y1="84"
                x2="150"
                y2="84"
                className="stroke-blue-400"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="46" cy="84" r="11" className="fill-navy-950 stroke-blue-300" strokeWidth="2.6" />
              <circle cx="46" cy="84" r="4" className="stroke-blue-500" strokeWidth="2.4" />
              <circle cx="132" cy="84" r="11" className="fill-navy-950 stroke-blue-300" strokeWidth="2.6" />
              <circle cx="132" cy="84" r="4" className="stroke-blue-500" strokeWidth="2.4" />
              <g
                transform="translate(65, 51)"
                className="stroke-blue-300"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round">
                <line x1="0" y1="-16" x2="0" y2="16" />
                <line x1="-13.86" y1="-8" x2="13.86" y2="8" />
                <line x1="13.86" y1="-8" x2="-13.86" y2="8" />
                <polyline points="-4,-11 0,-7 4,-11" />
                <polyline points="-4,11 0,7 4,11" />
                <polyline points="-11.5,-2 -7,-3.5 -8.5,-8" />
                <polyline points="8.5,8 7,3.5 11.5,2" />
                <polyline points="8.5,-8 7,-3.5 11.5,-2" />
                <polyline points="-11.5,2 -7,3.5 -8.5,8" />
              </g>
            </svg>
          </div>

          <div className="text-center md:text-left">
            <h2 className="mb-3 text-xxl leading-tight font-bold tracking-tight text-text-on-brand sm:text-display">
              Ready to optimize your cold chain?
            </h2>
            <p className="mb-6 max-w-md text-md leading-normal text-slate-300 sm:text-lg">
              Join leading businesses and start booking temperature-controlled pallet slots today.
            </p>
            <LinkButton
              href="/dashboard"
              size="lg"
              className="rounded-xl px-7 shadow-lg shadow-brand-600/30 transition-all hover:-translate-y-0.5 motion-reduce:transform-none">
              Get Started Now
            </LinkButton>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-surface/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p className="m-0">© 2026 ColdChain Pro. All rights reserved.</p>
          <nav className="flex items-center gap-6" aria-label="Footer">
            <a href="#home" className="transition-colors hover:text-text-on-brand">
              Privacy
            </a>
            <a href="#home" className="transition-colors hover:text-text-on-brand">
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
