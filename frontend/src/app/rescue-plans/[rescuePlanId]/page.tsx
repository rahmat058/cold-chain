import { RescuePlanDetail } from '@/components/pages'

export default async function RescuePlanDetailPage({ params }: { params: Promise<{ rescuePlanId: string }> }) {
  const { rescuePlanId } = await params
  return <RescuePlanDetail rescuePlanId={rescuePlanId} />
}
