import { Suspense } from 'react'
import { TruckDetail } from '@/components/pages'

export default async function TruckDetailPage({ params }: { params: Promise<{ truckId: string }> }) {
  const { truckId } = await params
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading truck…</div>}>
      <TruckDetail truckId={truckId} />
    </Suspense>
  )
}
