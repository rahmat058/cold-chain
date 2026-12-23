import { getEmergency, listEmergencies } from '@/services/emergencies'
import type { RescuePlanListItem } from './RescuePlans.Types'

export async function loadRescuePlans(): Promise<RescuePlanListItem[]> {
  const emergencies = await listEmergencies({ limit: 100 })
  const details = await Promise.all(emergencies.data.map((emergency) => getEmergency(emergency.id)))

  return details
    .flatMap((detail) =>
      detail.rescuePlans.map((plan) => ({
        rescuePlanId: plan.rescuePlanId,
        emergencyId: detail.id,
        truckId: detail.truckId,
        truckNumber: detail.truckNumber,
        emergencyType: detail.type,
        emergencySeverity: detail.severity,
        emergencyStatus: detail.status,
        status: plan.status,
        revision: plan.revision,
        plannerVersion: plan.plannerVersion,
        complete: plan.complete,
        createdAt: plan.createdAt,
      })),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}
