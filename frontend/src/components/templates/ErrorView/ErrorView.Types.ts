export type ErrorViewVariant = 'not-found' | 'error'

export interface ErrorViewProps {
  variant?: ErrorViewVariant
  error?: Error & { digest?: string }
  onRetry?: () => void
}
