import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Alert, AlertAction, AlertDescription, AlertTitle } from './Alert.Component'

describe('Alert', () => {
  it('renders the alert role with default and destructive variants', () => {
    render(
      <>
        <Alert variant="destructive">Booking failed</Alert>
        <Alert>Heads up</Alert>
      </>,
    )
    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(2)
    expect(alerts[0]).toHaveTextContent('Booking failed')
    expect(alerts[0]).toHaveClass('border-danger/30')
    expect(alerts[0]).toHaveClass('bg-danger/5')
    expect(alerts[0]).toHaveClass('text-danger')
    expect(alerts[1]).toHaveTextContent('Heads up')
    expect(alerts[1]).toHaveClass('border-border')
    expect(alerts[1]).toHaveClass('bg-surface')
  })

  it('renders title, description and action slots with merged classes', () => {
    render(
      <Alert variant="destructive" className="space-y-2">
        <AlertTitle>Failed</AlertTitle>
        <AlertDescription>Try again later.</AlertDescription>
        <AlertAction>
          <button type="button">Dismiss</button>
        </AlertAction>
      </Alert>,
    )
    const alert = screen.getByRole('alert')
    expect(alert).toHaveClass('space-y-2')
    expect(screen.getByText('Failed')).toHaveClass('font-semibold')
    expect(screen.getByText('Try again later.')).toHaveClass('text-text-secondary')
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument()
  })
})
