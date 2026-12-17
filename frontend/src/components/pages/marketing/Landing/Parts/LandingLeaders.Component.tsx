const leaders = [
  { id: 'pharmaceuticals', label: 'Pharmaceuticals' },
  { id: 'seafood', label: 'Seafood Exporters' },
  { id: 'food-suppliers', label: 'Food Suppliers' },
] as const

type LeaderId = (typeof leaders)[number]['id']

function LeaderIcon({ id }: { id: LeaderId }) {
  if (id === 'pharmaceuticals') {
    return (
      <svg
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
        aria-hidden="true">
        <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
        <path d="m8.5 8.5 7 7" />
      </svg>
    )
  }

  if (id === 'seafood') {
    return (
      <svg
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
        aria-hidden="true">
        <path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z" />
        <path d="M18 12v.5" />
        <path d="M2 9.5l4.5 2.5L2 14.5" />
      </svg>
    )
  }

  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  )
}

export function LandingLeaders() {
  return (
    <section id="leaders" aria-labelledby="leaders-title" className="bg-white py-14">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h2 id="leaders-title" className="mb-8 text-base font-bold text-text-heading sm:text-lg">
          Trusted by Industry Leaders
        </h2>
        <ul className="flex flex-wrap items-center justify-center gap-8 sm:gap-14">
          {leaders.map((leader) => (
            <li key={leader.id} className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-100 bg-brand-50 text-brand-600">
                <LeaderIcon id={leader.id} />
              </div>
              <span className="text-sm font-semibold text-slate-700">{leader.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
