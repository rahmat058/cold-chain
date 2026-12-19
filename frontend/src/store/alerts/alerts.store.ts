import { create } from 'zustand'
import type { AlertState } from './alerts.types'

export const useAlertStore = create<AlertState>()((set) => ({
  alertCount: 0,
  setAlertCount: (count) => set({ alertCount: Math.max(0, count) }),
}))
