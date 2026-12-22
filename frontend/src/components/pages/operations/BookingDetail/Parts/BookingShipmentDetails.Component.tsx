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

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Shipment reference</dt>
          <dd className="mt-1 mb-0 text-sm font-semibold text-text-primary">{booking.shipment.reference}</dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Route</dt>
          <dd className="mt-1 mb-0 inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
            <Icon name="route" size={15} strokeWidth={1.9} className="text-brand-500" />
            {booking.shipment.origin} → {booking.shipment.destination}
          </dd>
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
            {booking.shipment.deliveryBy ? formatDateTime(booking.shipment.deliveryBy) : 'Not specified'}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Shipment ID</dt>
          <dd className="mt-1 mb-0 font-mono text-sm font-semibold text-text-primary">
            {formatShortId(booking.shipment.id)}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Last updated</dt>
          <dd className="mt-1 mb-0 text-sm font-semibold text-text-primary">{formatDateTime(booking.updatedAt)}</dd>
        </div>
      </dl>
    </section>
  )
}
