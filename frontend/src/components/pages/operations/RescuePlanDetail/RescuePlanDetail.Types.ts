import type { ReactNode } from 'react'
import type {
  AffectedShipmentSnapshot,
  RejectedCandidate,
  RescueCandidate,
  RescuePlanAllocation,
  RescuePlanDetail,
  TriageAssistant,
} from '@/services/rescue'

export type RescueDecisionAction = 'approve' | 'execute' | 'reject'

export interface RescuePlanDetailProps {
  rescuePlanId: string
}

export interface RescuePlanHeaderProps {
  plan: RescuePlanDetail
  highlighted?: boolean
}

export interface RescueDecisionPanelProps {
  plan: RescuePlanDetail
  dispatcher: string
  onDispatcherChange: (value: string) => void
  rejectReason: string
  onRejectReasonChange: (value: string) => void
  isConfirmingApprove: boolean
  onStartApproveConfirm: () => void
  onCancelApproveConfirm: () => void
  isConfirmingExecute: boolean
  onStartExecuteConfirm: () => void
  onCancelExecuteConfirm: () => void
  isConfirmingReject: boolean
  onStartRejectConfirm: () => void
  onCancelRejectConfirm: () => void
  decisionError: string | null
  pendingAction: RescueDecisionAction | null
  onApprove: () => void
  onExecute: () => void
  onReject: () => void
  className?: string
}

export interface RescueCandidatesProps {
  candidates: RescueCandidate[]
}

export interface RescueTriageAssistantProps {
  assistant: TriageAssistant
}

export interface RejectedCandidatesProps {
  candidates: RejectedCandidate[]
  defaultOpen?: boolean
}

export interface RescueCargoProps {
  shipments: AffectedShipmentSnapshot[]
  allocations: RescuePlanAllocation[]
}

export interface SectionHeadingProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  titleId?: string
}
