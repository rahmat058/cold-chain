import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Landing } from './Landing.Layout'

describe('Landing page', () => {
  it('renders the hero headline and primary call to action', () => {
    render(<Landing />)
    expect(screen.getByRole('heading', { level: 1, name: /Smarter Capacity/ })).toBeInTheDocument()
    const startLinks = screen.getAllByRole('link', { name: 'Get Started' })
    expect(startLinks.length).toBeGreaterThan(0)
    startLinks.forEach((link) => expect(link).toHaveAttribute('href', '/dashboard'))
  })

  it('renders the key feature, visibility and industry sections', () => {
    render(<Landing />)
    expect(screen.getByRole('heading', { name: 'Key Features' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Track\. Allocate\. Rescue\./ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Supported Industries' })).toBeInTheDocument()
    expect(screen.getByText('Pharmaceuticals')).toBeInTheDocument()
    expect(screen.getByText('Seafood Exporters')).toBeInTheDocument()
    expect(screen.getByText('Perishable Foods')).toBeInTheDocument()
  })

  it('renders the hero image with descriptive alt text', () => {
    render(<Landing />)
    expect(screen.getByAltText(/refrigerated semi-truck/i)).toBeInTheDocument()
  })
})
