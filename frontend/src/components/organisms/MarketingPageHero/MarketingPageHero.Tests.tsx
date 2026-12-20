import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MarketingPageHero } from './MarketingPageHero.Component'

describe('MarketingPageHero', () => {
  it('renders the eyebrow, title, description and meta line', () => {
    render(
      <MarketingPageHero
        eyebrow="Legal"
        title="Privacy policy"
        description="How ColdChain Pro handles prototype data."
        meta="Last updated December 20, 2026"
      />,
    )

    expect(screen.getByText('Legal')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument()
    expect(screen.getByText('How ColdChain Pro handles prototype data.')).toBeInTheDocument()
    expect(screen.getByText('Last updated December 20, 2026')).toBeInTheDocument()
  })
})
