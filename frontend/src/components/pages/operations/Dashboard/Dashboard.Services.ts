import { listBookings } from '@/services/bookings'
import type { Booking } from '@/services/bookings'
import { getOverview } from '@/services/dashboard'
import { listEmergencies } from '@/services/emergencies'
import { listTrucks } from '@/services/trucks'
import type { DashboardData, TemperatureBucket, TemperatureBucketKey } from './Dashboard.Types'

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

export function formatTemperatureRange(minTemp: number, maxTemp: number): string {
  if (minTemp === maxTemp) return `${minTemp}°C`
  return `${minTemp}°C to ${maxTemp}°C`
}

export function categorizeTemperature(minTemp: number, maxTemp: number): TemperatureBucketKey {
  if (maxTemp <= -10) return 'frozen'
  if (minTemp >= 10) return 'ambient'
  return 'chilled'
}

function bucketLabel(key: TemperatureBucketKey): string {
  if (key === 'frozen') return 'Frozen (-20°C)'
  if (key === 'ambient') return 'Ambient (15–25°C)'
  return 'Chilled (2–8°C)'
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

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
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
