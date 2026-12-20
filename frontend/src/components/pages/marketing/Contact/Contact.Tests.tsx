import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Contact } from './Contact.Layout'

describe('Contact page', () => {
  it('renders the contact hero, channel links and FAQ', () => {
    render(<Contact />)

    expect(screen.getByRole('heading', { level: 1, name: 'Contact ColdChain Pro' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Where to go' })).toBeInTheDocument()

    expect(screen.getByRole('link', { name: /Operations overview/ })).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('link', { name: /Slot bookings/ })).toHaveAttribute('href', '/bookings')
    expect(screen.getByRole('link', { name: /Report an emergency/ })).toHaveAttribute('href', '/emergencies')
    expect(screen.getByRole('link', { name: /Rescue operations/ })).toHaveAttribute('href', '/rescue-plans')
    expect(screen.getByRole('link', { name: /Open operations console/ })).toHaveAttribute('href', '/dashboard')

    expect(screen.getByRole('heading', { level: 3, name: 'Do I need an account?' })).toBeInTheDocument()
    expect(screen.getByText(/There is no monitored email inbox/)).toBeInTheDocument()
  })
})
