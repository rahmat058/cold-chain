import { listBookings } from '@/services/bookings'
import type { Booking } from '@/services/bookings'
import { getOverview } from '@/services/dashboard'
import { listEmergencies } from '@/services/emergencies'
import { listTrucks } from '@/services/trucks'
import type { DashboardData, DashboardRange, TemperatureBucket, TemperatureBucketKey } from './Dashboard.Types'

export { formatDateTime, formatEta, formatTemperatureRange } from '@/utils/Format.Utils'

const RANGE_HOURS: Record<DashboardRange, number> = {
  '24h': 24,
  '7d': 24 * 7,
  '30d': 24 * 30,
}

export async function loadDashboardData(): Promise<DashboardData> {
  const [overview, trucksResult, bookingsResult, emergenciesResult] = await Promise.all([
    getOverview(),
    listTrucks({ limit: 100 }),
    listBookings({ limit: 100 }),
    listEmergencies({ limit: 100 }),
  ])

  return {
    overview,
    trucks: trucksResult.data,
    bookings: bookingsResult.data,
    emergencies: emergenciesResult.data,
  }
}

export function filterByTimeRange<T extends { createdAt: string }>(
  items: T[],
  range: DashboardRange,
  keepItem?: (item: T) => boolean,
): T[] {
  const cutoff = Date.now() - RANGE_HOURS[range] * 60 * 60 * 1000
  return items.filter((item) => {
    if (keepItem?.(item)) return true
    const timestamp = new Date(item.createdAt).getTime()
    return Number.isNaN(timestamp) || timestamp >= cutoff
  })
}

export function categorizeTemperature(minTemp: number, maxTemp: number): TemperatureBucketKey {
  if (maxTemp <= -10) return 'frozen'
  if (minTemp >= 10) return 'ambient'
  return 'chilled'
}

function bucketLabel(key: TemperatureBucketKey): string {
  if (key === 'frozen') return 'Frozen (-20°C)'
  if (key === 'ambient') return 'Ambient (15 to 25°C)'
  return 'Chilled (2 to 8°C)'
}

export function buildTemperatureBuckets(bookings: Booking[]): TemperatureBucket[] {
  const totals: Record<TemperatureBucketKey, number> = { frozen: 0, chilled: 0, ambient: 0 }

  for (const booking of bookings) {
    const key = categorizeTemperature(booking.shipment.requiredMinTemp, booking.shipment.requiredMaxTemp)
    totals[key] += booking.totalAllocated
  }

  const sum = totals.frozen + totals.chilled + totals.ambient

  return (['frozen', 'chilled', 'ambient'] as const).map((key) => ({
    key,
    label: bucketLabel(key),
    pallets: totals[key],
    percent: sum > 0 ? Math.round((totals[key] / sum) * 100) : 0,
  }))
}

export function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDashboardStamp(iso: string): { date: string; time: string } {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return { date: '—', time: '—' }
  return {
    date: new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date),
    time: new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date),
  }
}
