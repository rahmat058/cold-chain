import { Suspense } from 'react'
import { RescuePlanDetail } from '@/components/pages'

export default async function RescuePlanDetailPage({ params }: { params: Promise<{ rescuePlanId: string }> }) {
  const { rescuePlanId } = await params
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading rescue plan…</div>}>
      <RescuePlanDetail rescuePlanId={rescuePlanId} />
    </Suspense>
  )
}
