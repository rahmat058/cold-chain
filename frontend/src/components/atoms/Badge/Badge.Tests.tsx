import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Badge } from './Badge.Component'

describe('Badge', () => {
  it('renders the label and default neutral tone', () => {
    render(<Badge label="Stable" />)
    const badge = screen.getByText('Stable')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveClass('text-slate-600')
  })

  it('applies the requested status tone', () => {
    render(<Badge label="Disrupted" tone="danger" />)
    expect(screen.getByText('Disrupted')).toHaveClass('text-rose-600')
  })
})
