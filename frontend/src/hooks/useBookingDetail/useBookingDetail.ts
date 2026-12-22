import { useQuery } from '@tanstack/react-query'
import { useHighlightParam } from '@/hooks/useHighlightParam'
import { getBooking } from '@/services/bookings'

export function useBookingDetail(bookingId: string) {
  const highlightId = useHighlightParam()
  const isHighlighted = highlightId !== null && highlightId === bookingId

  const query = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => getBooking(bookingId),
    retry: false,
  })

  return {
    data: query.data,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    isFetching: query.isFetching,
    isHighlighted,
  }
}
