import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { Terms } from './Terms.Layout'

describe('Terms page', () => {
  it('renders the terms hero and policy sections', () => {
    render(<Terms />)

    expect(screen.getByRole('heading', { level: 1, name: 'Terms of service' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Bookings and idempotency' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Emergencies and rescue plans' })).toBeInTheDocument()
    expect(screen.getByText(/local deterministic heuristic-v1 planner/)).toBeInTheDocument()
  })

  it('links the table of contents and related pages', () => {
    render(<Terms />)

    const toc = screen.getByRole('navigation', { name: 'On this page' })
    expect(within(toc).getByRole('link', { name: 'Bookings and idempotency' })).toHaveAttribute(
      'href',
      '#bookings-and-idempotency',
    )

    const main = screen.getByRole('main')
    expect(within(main).getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
    expect(within(main).getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy')
    expect(within(main).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
  })
})
