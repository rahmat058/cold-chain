import { Badge, type BadgeTone } from '@/components/atoms'
import type { BookingStatus } from '@/services/bookings'
import { formatDateTime, formatTemperatureRange } from '../Dashboard.Services'
import type { DashboardShipmentsProps } from '../Dashboard.Types'
import { DashboardSectionLink } from './DashboardSectionLink.Component'

const statusMeta: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  CONFIRMED: { label: 'Confirmed', tone: 'info' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  DISRUPTED: { label: 'Disrupted', tone: 'danger' },
  COMPLETED: { label: 'Completed', tone: 'success' },
}

export function DashboardShipments({ bookings, onViewAll }: DashboardShipmentsProps) {
  const recent = [...bookings]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  return (
    <section
      className="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-card lg:col-span-5"
      aria-labelledby="recent-shipments-title">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="recent-shipments-title" className="text-lg font-bold text-text-heading">
          Recent Shipments
        </h2>
        <DashboardSectionLink label="View All" onClick={onViewAll} disabled={!onViewAll} />
      </div>

      {recent.length === 0 ? (
        <p className="rounded-md border border-border bg-surface-subtle p-4 text-md text-text-secondary">
          No shipments booked yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-96 border-collapse text-left">
            <thead>
              <tr className="border-b border-border/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                <th scope="col" className="pr-3 pb-3">
                  ID
                </th>
                <th scope="col" className="pr-3 pb-3">
                  Route
                </th>
                <th scope="col" className="pr-3 pb-3">
                  Temp. Range
                </th>
                <th scope="col" className="pr-3 pb-3">
                  Status
                </th>
                <th scope="col" className="pb-3 text-right">
                  ETA
                </th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {recent.map((booking) => {
                const meta = statusMeta[booking.status]
                return (
                  <tr
                    key={booking.bookingId}
                    className="border-b border-border/60 transition-colors last:border-b-0 hover:bg-surface-subtle/80">
                    <td className="py-3 pr-3 font-semibold text-text-heading">{booking.shipment.reference}</td>
                    <td className="py-3 pr-3 text-text-secondary">
                      {booking.shipment.origin} → {booking.shipment.destination}
                    </td>
                    <td className="py-3 pr-3 text-text-secondary">
                      {formatTemperatureRange(booking.shipment.requiredMinTemp, booking.shipment.requiredMaxTemp)}
                    </td>
                    <td className="py-3 pr-3">
                      <Badge label={meta.label} tone={meta.tone} />
                    </td>
                    <td className="py-3 text-right font-medium text-text-secondary">
                      {booking.shipment.deliveryBy ? formatDateTime(booking.shipment.deliveryBy) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
