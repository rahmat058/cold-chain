import Link from 'next/link'
import { Badge, Icon } from '@/components/atoms'
import { RouteMap, type RouteMapMarker } from '@/components/molecules'
import type { LandingFleetItem } from '../Landing.Types'

const fleetItems: LandingFleetItem[] = [
  {
    id: 'T-001',
    truck: 'Truck T-001',
    meta: '2–8°C · 12/16 pallets',
    statusLabel: 'Online',
    statusTone: 'success',
    utilization: 75,
    temperature: 'chilled',
  },
  {
    id: 'T-002',
    truck: 'Truck T-002',
    meta: '-20°C · 8/12 pallets',
    statusLabel: 'Online',
    statusTone: 'success',
    utilization: 67,
    temperature: 'frozen',
  },
  {
    id: 'T-003',
    truck: 'Truck T-003',
    meta: '2–8°C · 6/10 pallets',
    statusLabel: 'Online',
    statusTone: 'success',
    utilization: 60,
    temperature: 'chilled',
  },
  {
    id: 'T-004',
    truck: 'Truck T-004',
    meta: '-20°C · 4/8 pallets',
    statusLabel: 'At Risk',
    statusTone: 'warning',
    utilization: 50,
    temperature: 'frozen',
  },
]

const mapMarkers: RouteMapMarker[] = [
  {
    id: 'T-001',
    label: 'Truck T-001',
    detail: '2–8°C · 12/16 pallets · Online',
    tone: 'healthy',
    origin: 'Dhaka',
    destination: 'Chattogram',
  },
  {
    id: 'T-002',
    label: 'Truck T-002',
    detail: '-20°C · 8/12 pallets · Online',
    tone: 'healthy',
    origin: 'Dhaka',
    destination: 'Sylhet',
  },
  {
    id: 'T-003',
    label: 'Truck T-003',
    detail: '2–8°C · 6/10 pallets · Online',
    tone: 'healthy',
    origin: 'Dhaka',
    destination: 'Chattogram',
  },
  {
    id: 'T-004',
    label: 'Truck T-004',
    detail: '-20°C · 4/8 pallets · At Risk',
    tone: 'warning',
    origin: 'Dhaka',
    destination: 'Khulna',
  },
]

export function LandingVisibility() {
  return (
    <section id="how-it-works" className="bg-canvas py-16 lg:py-24">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-popover">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Icon name="truck" size={18} />
              </span>
              <h3 className="m-0 text-lg leading-tight font-semibold text-text-primary">Live Fleet</h3>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
              <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
              Realtime
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {fleetItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border bg-canvas/70 p-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={
                        item.statusTone === 'warning'
                          ? 'inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning'
                          : 'inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600'
                      }>
                      <Icon name="truck" size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-sm font-semibold text-text-primary">{item.truck}</p>
                      <p className="m-0 truncate text-xs text-text-secondary">{item.meta}</p>
                    </div>
                  </div>
                  <Badge label={item.statusLabel} tone={item.statusTone} />
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3">
              <RouteMap markers={mapMarkers} mapLabel="Live fleet route preview" className="min-h-48" />
              <p className="m-0 text-xs text-text-muted">
                Routes are illustrative previews of live fleet locations and temperature status.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start gap-4">
          <p className="m-0 text-sm font-semibold tracking-wider text-brand-600 uppercase">Real-time visibility</p>
          <h2 className="m-0 text-display leading-tight font-bold tracking-[-0.02em] text-text-primary">
            Track. Allocate. Rescue.
          </h2>
          <p className="m-0 max-w-xl text-lg leading-normal text-text-secondary">
            See live truck locations, temperature status and available capacity. Get instant alerts and let our
            deterministic planner find the best rescue options when trucks fail or lose cooling.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-md text-md font-semibold text-brand-600 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
            Explore Dashboard
            <Icon name="arrow-right" size={18} />
          </Link>
        </div>
      </div>
    </section>
  )
}
