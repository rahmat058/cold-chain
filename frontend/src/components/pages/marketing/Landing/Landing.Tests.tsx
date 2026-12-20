import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { Landing } from './Landing.Layout'

describe('Landing page', () => {
  it('renders the hero headline and primary call to action', () => {
    render(<Landing />)
    expect(screen.getByRole('heading', { level: 1, name: /Smart Capacity\. Safer Cargo\./ })).toBeInTheDocument()
    const startLinks = screen.getAllByRole('link', { name: 'Get Started' })
    expect(startLinks.length).toBeGreaterThan(0)
    startLinks.forEach((link) => expect(link).toHaveAttribute('href', '/dashboard'))
    expect(screen.getByRole('link', { name: /Start Booking/ })).toHaveAttribute('href', '/bookings')
    expect(screen.getByRole('button', { name: 'Watch Demo' })).toBeInTheDocument()
  })

  it('renders the platform highlights directly below the hero', () => {
    render(<Landing />)
    const highlights = screen.getByRole('region', { name: 'Platform highlights' })
    expect(within(highlights).getByRole('heading', { name: 'Real-time Slot Allocation' })).toBeInTheDocument()
    expect(within(highlights).getByRole('heading', { name: 'Emergency Re-allocation' })).toBeInTheDocument()
    expect(within(highlights).getByRole('heading', { name: 'Zero Spoilage' })).toBeInTheDocument()
    expect(within(highlights).getByRole('heading', { name: 'B2B Focused' })).toBeInTheDocument()
  })

  it('renders the key feature and industry sections', () => {
    render(<Landing />)
    expect(screen.getByRole('heading', { name: 'Key Features' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Dynamic Slot Allocation' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Supported Industries' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pharmaceuticals' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Seafood Exporters' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Perishable Foods' })).toBeInTheDocument()
  })

  it('renders the real-time visibility section and live fleet preview', () => {
    render(<Landing />)
    const visibility = screen.getByRole('region', { name: 'Track. Allocate. Rescue.' })
    expect(within(visibility).getByText('Real-Time Visibility')).toBeInTheDocument()
    expect(within(visibility).getByRole('heading', { name: 'Live Fleet' })).toBeInTheDocument()
    expect(within(visibility).getByText('Truck T-001')).toBeInTheDocument()
    expect(within(visibility).getByText('Truck T-004')).toBeInTheDocument()
    expect(within(visibility).getByText('At Risk')).toBeInTheDocument()
    expect(within(visibility).getByRole('img', { name: 'Live fleet route map' })).toBeInTheDocument()
    expect(within(visibility).getByRole('link', { name: /Explore Dashboard/ })).toHaveAttribute('href', '/dashboard')
  })

  it('renders the trusted industry leaders strip', () => {
    render(<Landing />)
    const leaders = screen.getByRole('region', { name: 'Trusted by Industry Leaders' })
    expect(within(leaders).getByText('Pharmaceuticals')).toBeInTheDocument()
    expect(within(leaders).getByText('Seafood Exporters')).toBeInTheDocument()
    expect(within(leaders).getByText('Food Suppliers')).toBeInTheDocument()
  })

  it('renders the hero image with descriptive alt text', () => {
    render(<Landing />)
    expect(screen.getByAltText(/White refrigerated ColdChain cargo truck/i)).toBeInTheDocument()
  })

  it('renders the footer brand, call to action and legal links', () => {
    render(<Landing />)
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByText('ColdChain Pro')).toBeInTheDocument()
    expect(within(footer).getByText('Your cold chain, our priority.')).toBeInTheDocument()
    expect(within(footer).getByRole('heading', { name: 'Ready to optimize your cold chain?' })).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: 'Get Started' })).toHaveAttribute('href', '/dashboard')
    expect(within(footer).getByText('© 2026 ColdChain Pro. All rights reserved.')).toBeInTheDocument()

    const legalNav = within(footer).getByRole('navigation', { name: 'Footer' })
    expect(within(legalNav).getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
    expect(within(legalNav).getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(within(legalNav).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
  })
})
