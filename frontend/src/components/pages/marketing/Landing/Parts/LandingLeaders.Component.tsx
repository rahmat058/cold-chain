import { LandingReveal } from './LandingReveal.Component'
import { LandingRevealItem } from './LandingRevealItem.Component'

const leaders = [
  { id: 'pharmaceuticals', label: 'Pharmaceuticals' },
  { id: 'seafood', label: 'Seafood Exporters' },
  { id: 'food-suppliers', label: 'Food Suppliers' },
] as const

function LeaderIcon({ id }: { id: string }) {
  if (id === 'pharmaceuticals') {
    return (
      <svg
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
        aria-hidden="true">
        <rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-45 12 12)" />
        <path d="m9 9 6 6" />
      </svg>
    )
  }
  if (id === 'seafood') {
    return (
      <svg
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
        aria-hidden="true">
        <path d="M2 12s4-4 8-4 6 2 8 4c-2 2-4 4-8 4s-8-4-8-4z" />
        <path d="M18 9l3-2v10l-3-2" />
        <circle cx="16" cy="12" r="1" fill="currentColor" stroke="none" />
      </svg>
    )
  }
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  )
}

export function LandingLeaders() {
  return (
    <section id="leaders" aria-labelledby="leaders-title" className="bg-hero py-16 sm:py-20">
      <div className="landing-container">
        <LandingReveal>
          <h2
            id="leaders-title"
            className="min-w-0 text-2xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-3xl lg:text-5xl">
            Trusted by Industry Leaders
          </h2>
        </LandingReveal>
        <LandingReveal
          as="ul"
          className="mt-8 grid grid-cols-1 divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          stagger={0.06}>
          {leaders.map((leader) => (
            <LandingRevealItem
              key={leader.id}
              as="li"
              className="flex min-w-0 items-center justify-start gap-3 py-5 sm:justify-center sm:px-6 sm:py-6">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <LeaderIcon id={leader.id} />
              </span>
              <span className="min-w-0 text-base font-semibold text-text-heading sm:text-lg">{leader.label}</span>
            </LandingRevealItem>
          ))}
        </LandingReveal>
      </div>
    </section>
  )
}
