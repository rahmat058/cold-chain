import { Badge, type BadgeTone } from '@/components/atoms'
import type { BookingStatus } from '@/services/bookings'
import { formatEta, formatTemperatureRange } from '../Dashboard.Services'
import type { DashboardShipmentsProps } from '../Dashboard.Types'
import { DashboardSectionLink } from './DashboardSectionLink.Component'

const statusMeta: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  DISRUPTED: { label: 'Disrupted', tone: 'danger' },
  COMPLETED: { label: 'Completed', tone: 'info' },
}

export function DashboardShipments({ bookings }: DashboardShipmentsProps) {
  const recent = [...bookings]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  return (
    <section
      className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card lg:col-span-5"
      aria-labelledby="recent-shipments-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="recent-shipments-title" className="text-base font-bold text-text-primary">
          Recent Shipments
        </h2>
        <DashboardSectionLink label="View All" href="/bookings" />
      </div>

      {recent.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
          No shipments booked yet.
        </p>
      ) : (
        <div className="custom-scroll -mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[430px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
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
            <tbody className="divide-y divide-slate-100 text-xs">
              {recent.map((booking) => {
                const meta = statusMeta[booking.status]
                return (
                  <tr key={booking.bookingId} className="transition-colors hover:bg-slate-50/80">
                    <td className="py-3.5 pr-3 font-semibold text-text-primary">{booking.shipment.reference}</td>
                    <td className="py-3.5 pr-3 text-slate-600">
                      {booking.shipment.origin} → {booking.shipment.destination}
                    </td>
                    <td className="py-3.5 pr-3 text-slate-600">
                      {formatTemperatureRange(booking.shipment.requiredMinTemp, booking.shipment.requiredMaxTemp)}
                    </td>
                    <td className="py-3.5 pr-3">
                      <Badge label={meta.label} tone={meta.tone} />
                    </td>
                    <td className="py-3.5 text-right font-medium text-slate-600">
                      {formatEta(booking.shipment.deliveryBy)}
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
