import { Badge, Button, type BadgeTone } from '@/components/atoms'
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
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
      aria-labelledby="recent-shipments-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-shipments-title" className="m-0 text-lg leading-tight font-semibold text-text-primary">
          Recent Shipments
        </h2>
        <DashboardSectionLink label="View all" onClick={onViewAll} disabled={!onViewAll} />
      </div>

      {recent.length === 0 ? (
        <p className="m-0 rounded-md border border-border bg-canvas p-4 text-md text-text-secondary">
          No shipments booked yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="bg-canvas">
                <th scope="col" className="rounded-l-md px-4 py-3 text-sm font-medium text-text-secondary">
                  Shipment ID
                </th>
                <th scope="col" className="px-4 py-3 text-sm font-medium text-text-secondary">
                  Route
                </th>
                <th scope="col" className="px-4 py-3 text-sm font-medium text-text-secondary">
                  Temperature
                </th>
                <th scope="col" className="px-4 py-3 text-sm font-medium text-text-secondary">
                  Pallets
                </th>
                <th scope="col" className="px-4 py-3 text-sm font-medium text-text-secondary">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-sm font-medium text-text-secondary">
                  Delivery by
                </th>
                <th scope="col" className="rounded-r-md px-4 py-3 text-sm font-medium text-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {recent.map((booking) => {
                const meta = statusMeta[booking.status]
                return (
                  <tr key={booking.bookingId} className="border-t border-border">
                    <td className="px-4 py-4 text-md font-semibold text-text-primary">{booking.shipment.reference}</td>
                    <td className="px-4 py-4 text-md text-text-secondary">
                      {booking.shipment.origin} → {booking.shipment.destination}
                    </td>
                    <td className="px-4 py-4 text-md text-text-primary">
                      {formatTemperatureRange(booking.shipment.requiredMinTemp, booking.shipment.requiredMaxTemp)}
                    </td>
                    <td className="px-4 py-4 text-md text-text-primary">
                      {booking.totalAllocated}
                      <span className="text-text-muted"> / {booking.shipment.palletCount}</span>
                    </td>
                    <td className="px-4 py-4">
                      <Badge label={meta.label} tone={meta.tone} />
                    </td>
                    <td className="px-4 py-4 text-md text-text-secondary">
                      {booking.shipment.deliveryBy ? formatDateTime(booking.shipment.deliveryBy) : '—'}
                    </td>
                    <td className="px-4 py-4">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={onViewAll}
                        disabled={!onViewAll}
                        aria-label={`View shipment ${booking.shipment.reference}`}>
                        View
                      </Button>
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
