import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { Privacy } from './Privacy.Layout'

describe('Privacy page', () => {
  it('renders the privacy hero and policy sections', () => {
    render(<Privacy />)

    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'What we collect' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'How we use data' })).toBeInTheDocument()
    expect(screen.getByText(/no signup, login, account profile or user management/i)).toBeInTheDocument()
  })

  it('links the table of contents and related pages', () => {
    render(<Privacy />)

    const toc = screen.getByRole('navigation', { name: 'On this page' })
    expect(within(toc).getByRole('link', { name: 'What we collect' })).toHaveAttribute('href', '#data-we-collect')

    const main = screen.getByRole('main')
    expect(within(main).getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
    expect(within(main).getByRole('link', { name: 'Terms of service' })).toHaveAttribute('href', '/terms')
    expect(
      within(main)
        .getAllByRole('link', { name: 'Contact' })
        .some((link) => link.getAttribute('href') === '/contact'),
    ).toBe(true)
  })
})
