import { Suspense } from 'react'
import { EmergencyDetail } from '@/components/pages'

export default async function EmergencyDetailPage({ params }: { params: Promise<{ emergencyId: string }> }) {
  const { emergencyId } = await params
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading emergency…</div>}>
      <EmergencyDetail emergencyId={emergencyId} />
    </Suspense>
  )
}
