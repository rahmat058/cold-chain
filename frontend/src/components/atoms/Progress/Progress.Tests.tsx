import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from './Progress.Component'

describe('Progress', () => {
  it('exposes accessible progress attributes from its value', () => {
    render(
      <Progress value={80} aria-label="Capacity utilization">
        <ProgressLabel>Capacity utilization</ProgressLabel>
        <ProgressValue />
      </Progress>,
    )
    const progress = screen.getByRole('progressbar', { name: 'Capacity utilization' })
    expect(progress).toHaveAttribute('aria-valuenow', '80')
    expect(screen.getByText('Capacity utilization')).toHaveClass('text-text-primary')
    expect(progress.querySelector('[data-slot="progress-value"]')).toHaveClass('tabular-nums')
  })

  it('renders composable progress parts with indicator styling', () => {
    const { container } = render(
      <Progress value={80} aria-label="Coverage" className="w-32">
        <ProgressLabel>Coverage</ProgressLabel>
        <ProgressValue />
        <ProgressTrack className="w-32">
          <ProgressIndicator style={{ width: '80%' }} />
        </ProgressTrack>
      </Progress>,
    )
    expect(screen.getByText('Coverage')).toHaveClass('text-text-primary')
    expect(container.querySelector('[data-slot="progress-track"]')).toHaveClass('w-32')
    expect(container.querySelector('[data-slot="progress-indicator"]')).toHaveClass('bg-brand-600')
  })
})
