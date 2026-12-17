import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LinkButton } from './LinkButton.Component'

describe('LinkButton', () => {
  it('renders an anchor with the href and label', () => {
    render(<LinkButton href="/dashboard">Get Started</LinkButton>)
    const link = screen.getByRole('link', { name: 'Get Started' })
    expect(link).toHaveAttribute('href', '/dashboard')
  })

  it('applies the secondary variant classes', () => {
    render(
      <LinkButton href="/dashboard" variant="secondary">
        Learn More
      </LinkButton>,
    )
    expect(screen.getByRole('link', { name: 'Learn More' })).toHaveClass('text-brand-600')
  })

  it('renders the ghost variant without a filled background', () => {
    render(
      <LinkButton href="/dashboard" variant="ghost">
        Login
      </LinkButton>,
    )
    expect(screen.getByRole('link', { name: 'Login' })).toHaveClass('bg-transparent')
  })
})
