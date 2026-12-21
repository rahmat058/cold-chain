import { Suspense } from 'react'
import { Bookings } from '@/components/pages'

export default function BookingsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading bookings…</div>}>
      <Bookings />
    </Suspense>
  )
}
