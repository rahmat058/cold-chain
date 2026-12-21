import type { ReactNode } from 'react'
import type { AffectedShipment, EmergencyDetail, RescuePlanSummary } from '@/services/emergencies'

export interface EmergencyDetailProps {
  emergencyId: string
}

export interface EmergencyDetailHeaderProps {
  emergency: EmergencyDetail
  highlighted?: boolean
}

export interface EmergencyReportDetailsProps {
  emergency: EmergencyDetail
}

export interface EmergencyCargoProps {
  shipments: AffectedShipment[]
}

export interface EmergencyPlansProps {
  plans: RescuePlanSummary[]
  onDeletePlan: (plan: RescuePlanSummary) => void
}

export interface EmergencyRescuePanelProps {
  emergency: EmergencyDetail
  isGenerating: boolean
  onGenerate: () => void
  className?: string
}

export interface EmergencySectionHeadingProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  titleId?: string
}
