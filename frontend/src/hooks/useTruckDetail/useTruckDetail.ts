import { useQuery } from '@tanstack/react-query'
import { useHighlightParam } from '@/hooks/useHighlightParam'
import { getTruck } from '@/services/trucks'

export function useTruckDetail(truckId: string) {
  const highlightId = useHighlightParam()
  const isHighlighted = highlightId !== null && highlightId === truckId

  const query = useQuery({
    queryKey: ['truck', truckId],
    queryFn: () => getTruck(truckId),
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
