'use client'

import { useState, type ReactNode } from 'react'
import { TooltipProvider } from '@/components/atoms'
import { GlobalSearch, Toaster } from '@/components/molecules'
import { useAlertCountSync } from '@/hooks/useAlertCountSync'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

function RuntimeProviders({ children }: { children: ReactNode }) {
  useAlertCountSync()

  return (
    <TooltipProvider>
      <Toaster>
        {children}
        <GlobalSearch />
      </Toaster>
    </TooltipProvider>
  )
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <RuntimeProviders>{children}</RuntimeProviders>
    </QueryClientProvider>
  )
}
