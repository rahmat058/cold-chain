import type { ReactNode } from 'react'

export type OperationsSection = 'overview' | 'trucks' | 'bookings' | 'emergencies' | 'rescue' | 'audit'

export interface MainLayoutProps {
  active: OperationsSection
  onNavigate: (section: OperationsSection) => void
  alertCount?: number
  children: ReactNode
}
