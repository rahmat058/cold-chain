import { cn } from '@/utils/ClassNames.Utils'
import type { LandingFeature } from '../Landing.Types'

const features: LandingFeature[] = [
  {
    id: 'allocation',
    title: 'Dynamic Slot Allocation',
    description: 'Book individual pallet slots across active trucks, not full truck rentals.',
  },
  {
    id: 'spoilage',
    title: 'Zero-Spillage Guarantee',
    description: 'Atomic booking with rollback prevents overselling and partial shipments.',
  },
  {
    id: 'recovery',
    title: 'Instant Disruption Recovery',
    description: 'AI-assisted rescue planning for cooling failures and route disruptions.',
  },
  {
    id: 'visibility',
    title: 'Full Visibility',
    description: 'Real-time tracking, temperature monitoring and instant alerts at every step.',
  },
]

function FeatureBadgeIcon({ id }: { id: LandingFeature['id'] }) {
  if (id === 'allocation') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        className="mb-4 -ml-1 h-14 w-14"
        fill="none"
        aria-hidden="true">
        <defs>
          <linearGradient id="shipBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>
          <filter id="shipShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0284C7" floodOpacity="0.22" />
          </filter>
        </defs>
        <rect
          x="8"
          y="6"
          width="48"
          height="48"
          rx="14"
          fill="url(#shipBg)"
          stroke="#BAE6FD"
          strokeWidth="1"
          filter="url(#shipShadow)"
        />
        <g stroke="#1665FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M41 34.5V25.5a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 23 25.5v9a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 41 34.5z" />
          <polyline points="23.4 24.8 32 29.8 40.6 24.8" />
          <line x1="32" y1="40.5" x2="32" y2="29.8" />
        </g>
      </svg>
    )
  }

  if (id === 'spoilage') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        className="mb-4 -ml-1 h-14 w-14"
        fill="none"
        aria-hidden="true">
        <defs>
          <linearGradient id="shieldBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>
          <filter id="shieldShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#1665FF" floodOpacity="0.24" />
          </filter>
        </defs>
        <circle
          cx="32"
          cy="30"
          r="24"
          fill="url(#shieldBg)"
          stroke="#BFDBFE"
          strokeWidth="1"
          filter="url(#shieldShadow)"
        />
        <g stroke="#1665FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 39.5s7.5-3.8 7.5-9.5V22.5L32 19.5l-7.5 3V30c0 5.7 7.5 9.5 7.5 9.5z" />
          <path d="m28.5 29.8 2.3 2.3 4.7-4.8" />
        </g>
      </svg>
    )
  }

  if (id === 'recovery') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        className="mb-4 -ml-1 h-14 w-14"
        fill="none"
        aria-hidden="true">
        <defs>
          <linearGradient id="boltBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
          <filter id="boltShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#3B82F6" floodOpacity="0.22" />
          </filter>
        </defs>
        <rect
          x="8"
          y="6"
          width="48"
          height="48"
          rx="14"
          fill="url(#boltBg)"
          stroke="#BFDBFE"
          strokeWidth="1"
          filter="url(#boltShadow)"
        />
        <path
          d="M33.5 19.5 24.5 31h7l-1 9.5 9-11.5h-7l1-9.5z"
          fill="none"
          stroke="#1665FF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className="mb-4 -ml-1 h-14 w-14"
      fill="none"
      aria-hidden="true">
      <defs>
        <linearGradient id="layerBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <filter id="layerShadow" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#4F46E5" floodOpacity="0.2" />
        </filter>
      </defs>
      <rect
        x="8"
        y="6"
        width="48"
        height="48"
        rx="14"
        fill="url(#layerBg)"
        stroke="#C7D2FE"
        strokeWidth="1"
        filter="url(#layerShadow)"
      />
      <g stroke="#1665FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="32 20 22 25 32 30 42 25 32 20" />
        <polyline points="22 30 32 35 42 30" />
        <polyline points="22 35 32 40 42 35" />
      </g>
    </svg>
  )
}

export function LandingFeatures() {
  return (
    <section id="features" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 sm:mb-12">
          <h2 className="text-2xl font-bold tracking-tight text-text-heading sm:text-3xl">Key Features</h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">Everything you need for a reliable cold chain.</p>
        </div>

        <div id="how-it-works" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div
              key={feature.id}
              className={cn(
                'group rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none',
                feature.id === 'recovery' ? 'hover:shadow-amber-500/5' : 'hover:shadow-blue-500/5',
              )}>
              <FeatureBadgeIcon id={feature.id} />
              <h3 className="mb-2 text-[15px] font-bold text-text-heading">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-slate-500">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
