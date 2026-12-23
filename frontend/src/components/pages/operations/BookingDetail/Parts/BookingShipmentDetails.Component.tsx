import { Badge, Icon } from '@/components/atoms'
import { bookingStatusMeta, bookingUrgencyMeta } from '@/utils/Status.Utils'
import { formatDateTime, formatShortId, formatTemperatureRange } from '@/utils/Format.Utils'
import type { BookingShipmentDetailsProps } from '../BookingDetail.Types'
import { BookingSectionHeading } from './BookingSectionHeading.Component'

const formatEnumLabel = (value: string): string => {
  const normalized = value.toLowerCase()
  return normalized.charAt(0).toUpperCase() + normalized.slice(1)
}

export function BookingShipmentDetails({ booking }: BookingShipmentDetailsProps) {
  const status = bookingStatusMeta[booking.status]
  const urgency = bookingUrgencyMeta[booking.shipment.urgency]

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="shipment-details-title">
      <BookingSectionHeading
        icon={<Icon name="clipboard" size={18} strokeWidth={1.9} />}
        title="Shipment details"
        titleId="shipment-details-title"
        description="Cargo requirements, route and delivery details recorded for this booking."
        action={<Badge label={status.label} tone={status.tone} />}
      />

      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 via-white to-sky-50 p-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white shadow-tile-brand">
            <Icon name="map-pin" size={15} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-2xs font-semibold tracking-wide text-brand-700/70 uppercase">Origin</p>
            <p className="m-0 truncate text-sm font-bold text-text-primary">{booking.shipment.origin}</p>
          </div>
        </div>
        <div className="hidden flex-1 items-center gap-1.5 sm:flex" aria-hidden="true">
          <span className="h-px flex-1 border-t border-dashed border-brand-200" />
          <span className="flex size-7 items-center justify-center rounded-full bg-white text-brand-600 shadow-soft ring-1 ring-brand-100">
            <Icon name="route" size={14} strokeWidth={2} />
          </span>
          <span className="h-px flex-1 border-t border-dashed border-brand-200" />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-start gap-2.5 sm:justify-end sm:text-right">
          <div className="min-w-0">
            <p className="m-0 text-2xs font-semibold tracking-wide text-sky-700/70 uppercase">Destination</p>
            <p className="m-0 truncate text-sm font-bold text-text-primary">{booking.shipment.destination}</p>
          </div>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-white shadow-soft">
            <Icon name="map-pin" size={15} strokeWidth={2} />
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Shipment reference</dt>
          <dd className="mt-1 mb-0 text-sm font-semibold text-text-primary">{booking.shipment.reference}</dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Required temperature</dt>
          <dd className="mt-1 mb-0 inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
            <Icon name="thermometer" size={15} strokeWidth={1.9} className="text-brand-500" />
            {formatTemperatureRange(booking.shipment.requiredMinTemp, booking.shipment.requiredMaxTemp)}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Urgency</dt>
          <dd className="mt-1.5 mb-0">
            <Badge label={urgency.label} tone={urgency.tone} />
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Shipment status</dt>
          <dd className="mt-1 mb-0 text-sm font-semibold text-text-primary">
            {formatEnumLabel(booking.shipment.status)}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Delivery deadline</dt>
          <dd className="mt-1 mb-0 text-sm font-semibold text-text-primary">
            {(booking.shipment.spoilageDeadline ?? booking.shipment.deliveryBy)
              ? formatDateTime(booking.shipment.spoilageDeadline ?? booking.shipment.deliveryBy ?? '')
              : 'Not specified'}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Shipment ID</dt>
          <dd className="mt-1 mb-0 font-mono text-sm font-semibold text-text-primary">
            {formatShortId(booking.shipment.id)}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Booking created</dt>
          <dd className="mt-1 mb-0 text-sm font-semibold text-text-primary">{formatDateTime(booking.createdAt)}</dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Last updated</dt>
          <dd className="mt-1 mb-0 text-sm font-semibold text-text-primary">{formatDateTime(booking.updatedAt)}</dd>
        </div>
      </dl>
    </section>
  )
}
