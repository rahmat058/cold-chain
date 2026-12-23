import { useQuery } from '@tanstack/react-query'
import { getTruckSlots } from '@/services/trucks'

export function useTruckSlots(truckId: string) {
  const query = useQuery({
    queryKey: ['truck', truckId, 'slots'],
    queryFn: () => getTruckSlots(truckId),
    retry: false,
  })

  return {
    data: query.data,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    isFetching: query.isFetching,
  }
}
