'use client'

import { useEffect } from 'react'
import { ErrorView } from '@/components/templates'

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Unhandled application error:', error)
  }, [error])

  return <ErrorView variant="error" error={error} onRetry={reset} />
}
