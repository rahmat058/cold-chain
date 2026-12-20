import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Reveal, RevealItem } from './Reveal.Component'

describe('Reveal', () => {
  it('renders children with the reveal motion attribute', () => {
    render(<Reveal>Section content</Reveal>)

    expect(screen.getByText('Section content')).toBeInTheDocument()
    expect(document.querySelector('[data-motion-reveal]')).not.toBeNull()
  })

  it('supports semantic tags and accessible labels', () => {
    render(
      <Reveal as="section" aria-label="Privacy policy details">
        Body
      </Reveal>,
    )

    expect(screen.getByRole('region', { name: 'Privacy policy details' })).toBeInTheDocument()
  })

  it('renders reveal items with the item motion attribute', () => {
    render(
      <Reveal as="ul">
        <RevealItem as="li">Item one</RevealItem>
      </Reveal>,
    )

    expect(screen.getByRole('listitem')).toHaveTextContent('Item one')
    expect(document.querySelector('[data-motion-reveal-item]')).not.toBeNull()
  })
})
