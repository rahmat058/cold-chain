import type { ReactNode } from 'react'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl'

export interface ModalProps {
  open: boolean
  title: string
  description?: string
  size?: ModalSize
  closeDisabled?: boolean
  onClose: () => void
  children: ReactNode
}
