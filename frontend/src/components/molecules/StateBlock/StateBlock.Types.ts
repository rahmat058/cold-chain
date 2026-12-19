import type { IconName } from '@/components/atoms'

export type StateBlockKind = 'loading' | 'empty' | 'error'

export interface StateBlockProps {
  kind: StateBlockKind
  title: string
  description?: string
  icon?: IconName
  onRetry?: () => void
  retrying?: boolean
}
