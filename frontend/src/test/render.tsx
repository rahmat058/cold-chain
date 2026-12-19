import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { TooltipProvider } from '@/components/atoms'
import { Toaster } from '@/components/molecules'

export function renderWithProviders(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster>{ui}</Toaster>
      </TooltipProvider>
    </QueryClientProvider>,
  )
}
