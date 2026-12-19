import { useAlertStore } from '@/store/alerts'

export function useAlertCount(): number {
  return useAlertStore((state) => state.alertCount)
}
