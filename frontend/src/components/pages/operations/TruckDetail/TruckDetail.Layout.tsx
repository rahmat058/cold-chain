'use client'

import { StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import { useTruckDetail } from '@/hooks/useTruckDetail'
import { useTruckSlots } from '@/hooks/useTruckSlots'
import { useTruckTelemetry } from '@/hooks/useTruckTelemetry'
import { TruckCapacityBreakdown } from './Parts/TruckCapacityBreakdown.Component'
import { TruckDetailHeader } from './Parts/TruckDetailHeader.Component'
import { TruckDetailSkeleton } from './Parts/TruckDetailSkeleton.Component'
import { TruckRouteLocation } from './Parts/TruckRouteLocation.Component'
import { TruckSlots } from './Parts/TruckSlots.Component'
import { TruckTelemetryForm } from './Parts/TruckTelemetryForm.Component'
import { TruckTemperatureZones } from './Parts/TruckTemperatureZones.Component'
import type { TruckDetailProps } from './TruckDetail.Types'

export function TruckDetail({ truckId }: TruckDetailProps) {
  const { data, isPending, isError, error, refetch, isFetching, isHighlighted } = useTruckDetail(truckId)
  const slots = useTruckSlots(truckId)
  const telemetry = useTruckTelemetry(truckId)

  if (isPending) {
    return (
      <MainLayout active="trucks">
        <TruckDetailSkeleton />
      </MainLayout>
    )
  }

  if (isError || !data) {
    return (
      <MainLayout active="trucks">
        <StateBlock
          kind="error"
          title={error instanceof Error ? error.message : 'Unable to load the truck.'}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      </MainLayout>
    )
  }

  return (
    <MainLayout active="trucks">
      <div className="space-y-5">
        <TruckDetailHeader truck={data} highlighted={isHighlighted} />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-8">
            <TruckCapacityBreakdown truck={data} />
            <TruckSlots
              data={slots.data}
              isPending={slots.isPending}
              isError={slots.isError}
              error={slots.error}
              isFetching={slots.isFetching}
              onRetry={() => void slots.refetch()}
            />
            <TruckTemperatureZones truck={data} />
          </div>
          <div className="space-y-5 xl:sticky xl:top-6 xl:col-span-4 xl:self-start">
            <TruckRouteLocation truck={data} />
            <TruckTelemetryForm
              result={telemetry.result}
              apiError={telemetry.error}
              isSubmitting={telemetry.isSubmitting}
              onSubmit={telemetry.recordTelemetry}
            />
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
