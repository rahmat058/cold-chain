import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Landing } from './Landing.Layout'

describe('Landing page', () => {
  it('renders the hero headline and primary call to action', () => {
    render(<Landing />)
    expect(screen.getByRole('heading', { level: 1, name: /Smart Capacity\. Safer Cargo\./ })).toBeInTheDocument()
    const startLinks = screen.getAllByRole('link', { name: 'Get Started' })
    expect(startLinks.length).toBeGreaterThan(0)
    startLinks.forEach((link) => expect(link).toHaveAttribute('href', '/dashboard'))
    expect(screen.getByRole('link', { name: /Start Booking/ })).toHaveAttribute('href', '/dashboard')
  })

  it('renders the key feature and industry sections', () => {
    render(<Landing />)
    expect(screen.getByRole('heading', { name: 'Key Features' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Dynamic Slot Allocation' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Supported Industries' })).toBeInTheDocument()
    expect(screen.getByText('Pharmaceuticals')).toBeInTheDocument()
    expect(screen.getByText('Seafood Exporters')).toBeInTheDocument()
    expect(screen.getByText('Perishable Foods')).toBeInTheDocument()
  })

  it('renders the hero image with descriptive alt text', () => {
    render(<Landing />)
    expect(screen.getByAltText(/White refrigerated ColdChain cargo truck/i)).toBeInTheDocument()
  })
})
