import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getOverview } from '@/services/dashboard'
import { useAlertStore } from '@/store/alerts'

async function loadActiveEmergencyCount(): Promise<number> {
  const overview = await getOverview()
  return overview.activeEmergencies
}

export function useAlertCountSync() {
  const setAlertCount = useAlertStore((state) => state.setAlertCount)
  const { data } = useQuery({
    queryKey: ['alerts', 'active-emergencies'],
    queryFn: loadActiveEmergencyCount,
    retry: false,
  })

  useEffect(() => {
    if (typeof data === 'number') {
      setAlertCount(data)
    }
  }, [data, setAlertCount])
}
