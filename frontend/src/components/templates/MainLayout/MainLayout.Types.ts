import type { ReactNode } from 'react'

export type OperationsSection = 'overview' | 'trucks' | 'bookings' | 'emergencies' | 'rescue' | 'simulations' | 'audit'

export interface MainLayoutProps {
  active: OperationsSection
  children: ReactNode
}
