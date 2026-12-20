import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MarketingLayout } from './MarketingLayout.Component'

describe('MarketingLayout', () => {
  it('renders the header, main content and footer legal links', () => {
    render(
      <MarketingLayout isLanding>
        <p>Page content</p>
      </MarketingLayout>,
    )

    expect(screen.getByRole('link', { name: 'ColdChain home' })).toHaveAttribute('href', '#home')
    expect(screen.getByRole('main')).toHaveTextContent('Page content')

    const footer = screen.getByRole('contentinfo')
    const legalNav = within(footer).getByRole('navigation', { name: 'Footer' })
    expect(within(legalNav).getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
    expect(within(legalNav).getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(within(legalNav).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
    expect(within(footer).getByRole('link', { name: 'Get Started' })).toHaveAttribute('href', '/dashboard')
  })

  it('uses root-relative section links on marketing subpages', () => {
    render(
      <MarketingLayout>
        <p>Subpage content</p>
      </MarketingLayout>,
    )

    const mainNav = screen.getByRole('navigation', { name: 'Main Navigation' })
    expect(within(mainNav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/#home')
    expect(within(mainNav).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '/#features')
    expect(within(mainNav).getByRole('link', { name: 'How It Works' })).toHaveAttribute('href', '/#how-it-works')
    expect(within(mainNav).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/#industries')
    expect(within(mainNav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'ColdChain home' })).toHaveAttribute('href', '/')
  })

  it('opens and closes the mobile menu', async () => {
    render(
      <MarketingLayout isLanding>
        <p>Page content</p>
      </MarketingLayout>,
    )

    const toggle = screen.getByRole('button', { name: 'Toggle Menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById('mobile-menu')).toBeNull()

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const menu = document.getElementById('mobile-menu')
    expect(menu).not.toBeNull()
    expect(within(menu as HTMLElement).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '#features')
    expect(within(menu as HTMLElement).getByRole('link', { name: 'Get Started' })).toHaveAttribute('href', '/dashboard')

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(document.getElementById('mobile-menu')).toBeNull())
  })
})
