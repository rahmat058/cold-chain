import { Badge, Icon } from '@/components/atoms'
import { formatTemperatureRange } from '@/utils/Format.Utils'
import type { TruckTemperatureZonesProps } from '../TruckDetail.Types'
import { TruckSectionHeading } from './TruckSectionHeading.Component'

export function TruckTemperatureZones({ truck }: TruckTemperatureZonesProps) {
  const zones = truck.temperatureZones

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="temperature-zones-title">
      <TruckSectionHeading
        icon={<Icon name="thermometer" size={18} strokeWidth={1.9} />}
        title="Temperature zones"
        titleId="temperature-zones-title"
        description="Cargo temperature ranges this truck can safely carry for bookings and rescue matching."
        action={<Badge label={`${zones.length} zone${zones.length === 1 ? '' : 's'}`} tone="info" />}
      />

      {zones.length === 0 ? (
        <p className="m-0 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
          No temperature zones are configured for this truck. Add at least one zone from the trucks list before planning
          cargo.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {zones.map((zone, index) => (
            <div
              key={`${zone.minTemp}-${zone.maxTemp}-${index}`}
              className="group relative overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-white p-4 shadow-soft">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-8 size-24 rounded-full bg-sky-200/30 blur-2xl"
              />
              <div className="relative flex items-center justify-between gap-2">
                <span className="text-2xs font-semibold tracking-wide text-sky-700/75 uppercase">Zone {index + 1}</span>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-white shadow-soft">
                  <Icon name="snowflake" size={16} strokeWidth={2} />
                </span>
              </div>
              <p className="relative mt-2 mb-0 text-lg leading-tight font-bold text-text-primary">
                {formatTemperatureRange(zone.minTemp, zone.maxTemp)}
              </p>
              <p className="relative mt-1 mb-0 text-xs leading-relaxed text-slate-500">
                Supports cargo requiring {formatTemperatureRange(zone.minTemp, zone.maxTemp)}.
              </p>
              <p className="relative mt-3 mb-0 flex items-center gap-2 text-2xs font-semibold text-sky-700 tabular-nums">
                <span className="size-1.5 rounded-full bg-sky-500" aria-hidden="true" />
                {zone.minTemp}°C
                <span
                  aria-hidden="true"
                  className="h-px flex-1 bg-gradient-to-r from-sky-300 via-brand-400 to-accent-purple"
                />
                {zone.maxTemp}°C
                <span className="size-1.5 rounded-full bg-accent-purple" aria-hidden="true" />
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
