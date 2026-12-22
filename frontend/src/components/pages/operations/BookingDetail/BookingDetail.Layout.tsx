'use client'

import { StateBlock } from '@/components/molecules'
import { MainLayout } from '@/components/templates'
import { useBookingDetail } from '@/hooks/useBookingDetail'
import { BookingAllocations } from './Parts/BookingAllocations.Component'
import { BookingDetailHeader } from './Parts/BookingDetailHeader.Component'
import { BookingDetailSkeleton } from './Parts/BookingDetailSkeleton.Component'
import { BookingShipmentDetails } from './Parts/BookingShipmentDetails.Component'
import type { BookingDetailProps } from './BookingDetail.Types'

export function BookingDetail({ bookingId }: BookingDetailProps) {
  const { data, isPending, isError, error, refetch, isFetching, isHighlighted } = useBookingDetail(bookingId)

  if (isPending) {
    return (
      <MainLayout active="bookings">
        <BookingDetailSkeleton />
      </MainLayout>
    )
  }

  if (isError || !data) {
    return (
      <MainLayout active="bookings">
        <StateBlock
          kind="error"
          title={error instanceof Error ? error.message : 'Unable to load the booking.'}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      </MainLayout>
    )
  }

  return (
    <MainLayout active="bookings">
      <div className="space-y-5">
        <BookingDetailHeader booking={data} highlighted={isHighlighted} />
        <BookingShipmentDetails booking={data} />
        <BookingAllocations booking={data} />
      </div>
    </MainLayout>
  )
}
