import { Suspense } from 'react'
import { BookingDetail } from '@/components/pages'

export default async function BookingDetailPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading booking…</div>}>
      <BookingDetail bookingId={bookingId} />
    </Suspense>
  )
}
