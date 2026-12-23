import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/test/render'
import { ErrorView } from './ErrorView.Component'

describe('ErrorView', () => {
  it('renders the 404 experience with recovery actions and console quick links', () => {
    renderWithProviders(<ErrorView variant="not-found" />)

    expect(screen.getByRole('heading', { name: 'This page has slipped off route.' })).toBeInTheDocument()
    expect(screen.getByText('Route not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Back to dashboard/ })).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('link', { name: /Go to home/ })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /Bookings/ })).toHaveAttribute('href', '/bookings')
    expect(screen.getByRole('link', { name: /Rescue operations/ })).toHaveAttribute('href', '/rescue-plans')
    expect(screen.getByRole('link', { name: /Load tests/ })).toHaveAttribute('href', '/simulations')
    expect(screen.getByRole('img', { name: /missing stop/ })).toBeInTheDocument()
  })

  it('renders the runtime error experience, hides raw error messages and retries on action', async () => {
    const onRetry = vi.fn()
    const error = Object.assign(new Error('SQL connection string leaked here'), { digest: 'ERR-REF-123' })
    renderWithProviders(<ErrorView variant="error" error={error} onRetry={onRetry} />)

    expect(screen.getByRole('heading', { name: 'We couldn’t finish loading this screen.' })).toBeInTheDocument()
    expect(screen.getByText('Unexpected error')).toBeInTheDocument()
    expect(screen.getByText('ERR-REF-123')).toBeInTheDocument()
    expect(screen.queryByText(/SQL connection string/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Back to dashboard/ })).toHaveAttribute('href', '/dashboard')

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
