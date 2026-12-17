import { EmergencyDetail } from '@/components/pages'

export default async function EmergencyDetailPage({ params }: { params: Promise<{ emergencyId: string }> }) {
  const { emergencyId } = await params
  return <EmergencyDetail emergencyId={emergencyId} />
}
