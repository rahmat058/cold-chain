'use client'

import { StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import { useTruckDetail } from '@/hooks/useTruckDetail'
import { TruckCapacityBreakdown } from './Parts/TruckCapacityBreakdown.Component'
import { TruckDetailHeader } from './Parts/TruckDetailHeader.Component'
import { TruckDetailSkeleton } from './Parts/TruckDetailSkeleton.Component'
import { TruckRouteLocation } from './Parts/TruckRouteLocation.Component'
import { TruckTemperatureZones } from './Parts/TruckTemperatureZones.Component'
import type { TruckDetailProps } from './TruckDetail.Types'

export function TruckDetail({ truckId }: TruckDetailProps) {
  const { data, isPending, isError, error, refetch, isFetching, isHighlighted } = useTruckDetail(truckId)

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
            <TruckTemperatureZones truck={data} />
          </div>
          <div className="xl:sticky xl:top-6 xl:col-span-4 xl:self-start">
            <TruckRouteLocation truck={data} />
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
