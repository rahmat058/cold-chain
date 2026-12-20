const leaders = [
  { id: 'pharmaceuticals', label: 'Pharmaceuticals' },
  { id: 'seafood', label: 'Seafood Exporters' },
  { id: 'food-suppliers', label: 'Food Suppliers' },
] as const

export function LandingLeaders() {
  return (
    <section id="leaders" aria-labelledby="leaders-title" className="border-y border-border bg-canvas py-20 sm:py-28">
      <div className="landing-container landing-view-reveal">
        <h2
          id="leaders-title"
          className="min-w-0 text-2xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:text-3xl lg:text-5xl">
          Trusted by Industry Leaders
        </h2>
        <ul className="mt-10 grid grid-cols-1 divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {leaders.map((leader) => (
            <li
              key={leader.id}
              className="min-w-0 py-6 text-2xl font-extrabold tracking-tight text-balance break-words text-text-heading sm:px-6 sm:py-8 lg:text-4xl">
              {leader.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
