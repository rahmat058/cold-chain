import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StateBlock } from './StateBlock.Component'

describe('StateBlock', () => {
  it('renders loading and empty messages', () => {
    const { rerender } = render(<StateBlock kind="loading" title="Loading trucks…" />)
    expect(screen.getByText('Loading trucks…')).toBeInTheDocument()
    rerender(<StateBlock kind="empty" title="No trucks yet" description="Create the first truck." />)
    expect(screen.getByText('No trucks yet')).toBeInTheDocument()
    expect(screen.getByText('Create the first truck.')).toBeInTheDocument()
  })

  it('renders an error alert with a retry action', async () => {
    const onRetry = vi.fn()
    render(<StateBlock kind="error" title="Something failed" onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Something failed')
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
