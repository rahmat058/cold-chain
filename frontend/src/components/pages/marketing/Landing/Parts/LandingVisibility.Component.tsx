import Link from 'next/link'
import { Badge, Icon } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'

const fleetRows = [
  { id: 'T-001', name: 'Truck T-001', temperature: '2–8°C', capacity: '12/16 pallets', status: 'Online' as const },
  { id: 'T-002', name: 'Truck T-002', temperature: '-20°C', capacity: '8/12 pallets', status: 'Online' as const },
  { id: 'T-003', name: 'Truck T-003', temperature: '2–8°C', capacity: '6/10 pallets', status: 'Online' as const },
  { id: 'T-004', name: 'Truck T-004', temperature: '-20°C', capacity: '4/8 pallets', status: 'At Risk' as const },
]

export function LandingVisibility() {
  return (
    <section
      id="visibility"
      aria-labelledby="visibility-title"
      className="border-y border-slate-200/70 bg-hero py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <div className="flex min-h-[290px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_14px_40px_rgba(11,25,44,0.08)]">
              <div className="flex w-11 shrink-0 flex-col items-center gap-4 bg-navy-950 py-4 sm:w-12">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-600 text-white">
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    viewBox="0 0 24 24"
                    aria-hidden="true">
                    <line x1="12" y1="2" x2="12" y2="22" />
                    <path d="m18 16-6-4 6-4" />
                  </svg>
                </div>
                <span className="h-0.5 w-4 rounded-full bg-white/30" />
                <span className="h-4 w-4 rounded bg-white/10" />
                <span className="h-4 w-4 rounded bg-white/10" />
                <span className="h-4 w-4 rounded bg-white/10" />
              </div>

              <div className="grid flex-1 grid-cols-1 sm:grid-cols-12">
                <div className="border-b border-slate-100 p-4 sm:col-span-6 sm:border-r sm:border-b-0 sm:p-5">
                  <h3 className="mb-4 text-sm font-bold text-text-heading">Live Fleet</h3>
                  <div className="space-y-3">
                    {fleetRows.map((row) => (
                      <div key={row.id} className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className={cn(
                              'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                              row.status === 'Online' ? 'bg-brand-50 text-brand-600' : 'bg-amber-50 text-amber-500',
                            )}>
                            <Icon name="truck" size={14} strokeWidth={2} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-text-heading">{row.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {row.temperature} &nbsp; {row.capacity}
                            </p>
                          </div>
                        </div>
                        <Badge label={row.status} tone={row.status === 'Online' ? 'success' : 'warning'} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative min-h-[220px] bg-[#EAF3FF] sm:col-span-6">
                  <svg
                    viewBox="0 0 260 240"
                    className="h-full w-full object-cover"
                    fill="none"
                    role="img"
                    aria-label="Live fleet route map">
                    <rect width="260" height="240" fill="#EAF3FF" />
                    <path
                      d="M0 55 L260 35 M0 145 L260 120 M70 0 L95 240 M180 0 L155 240"
                      stroke="#D5E6FA"
                      strokeWidth="3"
                    />
                    <path
                      d="M48 148 C82 142, 98 182, 134 156 C168 130, 174 88, 204 68"
                      stroke="#1665FF"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <g transform="translate(36, 126)">
                      <path
                        d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 19 12 19s12-10.5 12-19c0-6.63-5.37-12-12-12z"
                        fill="#1665FF"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <circle cx="12" cy="12" r="4" fill="#FFFFFF" />
                    </g>
                    <g transform="translate(122, 134)">
                      <path
                        d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 19 12 19s12-10.5 12-19c0-6.63-5.37-12-12-12z"
                        fill="#1665FF"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <circle cx="12" cy="12" r="4" fill="#FFFFFF" />
                    </g>
                    <g transform="translate(192, 46)">
                      <path
                        d="M12 0C5.37 0 0 5.37 0 12c0 8.5 12 19 12 19s12-10.5 12-19c0-6.63-5.37-12-12-12z"
                        fill="#1665FF"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <circle cx="12" cy="12" r="4" fill="#FFFFFF" />
                    </g>
                  </svg>
                  <ul className="sr-only">
                    <li>Route map showing three active fleet stops on a live logistics route.</li>
                    <li>Truck T-001 is online with 12 of 16 pallets used.</li>
                    <li>Truck T-002 is online with 8 of 12 pallets used.</li>
                    <li>Truck T-003 is online with 6 of 10 pallets used.</li>
                    <li>Truck T-004 is at risk with 4 of 8 pallets used.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="mb-3 text-xs font-bold tracking-wider text-brand-600 uppercase">Real-Time Visibility</p>
            <h2
              id="visibility-title"
              className="mb-4 text-3xl font-extrabold tracking-tight text-text-heading sm:text-4xl">
              Track. Allocate. Rescue.
            </h2>
            <p className="mb-6 text-base leading-relaxed text-slate-600">
              See live truck locations, temperature status and available capacity. Get instant alerts and let our
              AI-powered planner find the best rescue options when needed.
            </p>
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2 rounded-lg text-sm font-bold text-brand-600 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
              <span>Explore Dashboard</span>
              <Icon
                name="arrow-right"
                size={16}
                strokeWidth={2}
                className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
