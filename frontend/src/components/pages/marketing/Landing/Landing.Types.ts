import type { IconName } from '@/components/atoms'

export interface LandingQuickFeature {
  id: string
  label: string
  icon: IconName
}

export interface LandingFeature {
  id: string
  title: string
  description: string
  icon: string
}

export interface LandingFleetItem {
  id: string
  truck: string
  meta: string
  statusLabel: string
  statusTone: 'success' | 'warning'
  utilization: number
  temperature: string
}

export interface LandingIndustry {
  id: string
  title: string
  description: string
  image: string
}
