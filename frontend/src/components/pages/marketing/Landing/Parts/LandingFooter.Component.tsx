import { LinkButton } from '@/components/atoms'

export function LandingFooter() {
  return (
    <footer id="contact" className="bg-navy-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-8 md:flex-row md:gap-14">
          <div className="shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 180 110"
              className="h-auto w-40 sm:w-48"
              fill="none"
              aria-hidden="true">
              <g stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <rect x="14" y="22" width="102" height="58" rx="6" stroke="#60A5FA" />
                <path d="M116 38h24l18 22v20a4 4 0 0 1-4 4h-38V38z" />
                <path d="M124 46h13l12 14h-25V46z" stroke="#93C5FD" strokeWidth="2" />
                <line x1="20" y1="84" x2="150" y2="84" stroke="#60A5FA" />
                <circle cx="46" cy="84" r="11" fill="#081C36" stroke="#93C5FD" strokeWidth="2.6" />
                <circle cx="46" cy="84" r="4" />
                <circle cx="132" cy="84" r="11" fill="#081C36" stroke="#93C5FD" strokeWidth="2.6" />
                <circle cx="132" cy="84" r="4" />
                <g transform="translate(65, 51)" stroke="#93C5FD" strokeWidth="2.2">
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
              </g>
            </svg>
          </div>

          <div className="text-center md:text-left">
            <h2 className="mb-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Ready to optimize your cold chain?
            </h2>
            <p className="mb-6 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
              Join leading businesses and start booking temperature-controlled pallet slots today.
            </p>
            <LinkButton
              href="/dashboard"
              size="lg"
              className="px-7 shadow-lg shadow-blue-600/30 hover:-translate-y-0.5 motion-reduce:transform-none">
              Get Started Now
            </LinkButton>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 ColdChain Pro. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#home" className="transition-colors hover:text-white">
              Privacy
            </a>
            <a href="#home" className="transition-colors hover:text-white">
              Terms
            </a>
            <a href="#contact" className="transition-colors hover:text-white">
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
