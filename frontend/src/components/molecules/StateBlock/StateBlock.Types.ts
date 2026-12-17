export type StateBlockKind = 'loading' | 'empty' | 'error'

export interface StateBlockProps {
  kind: StateBlockKind
  title: string
  description?: string
  onRetry?: () => void
  retrying?: boolean
}
