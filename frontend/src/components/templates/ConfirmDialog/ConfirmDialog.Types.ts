import type { ReactNode } from 'react'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  pending?: boolean
  error?: string | null
  destructive?: boolean
  onConfirm: () => void
  onClose: () => void
}
