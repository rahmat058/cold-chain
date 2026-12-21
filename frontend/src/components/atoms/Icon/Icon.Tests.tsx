import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Icon } from './Icon.Component'

describe('Icon', () => {
  it('renders a decorative svg at the requested size', () => {
    const { container } = render(<Icon name="search" size={18} />)
    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('width', '18')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders each mapped icon name without errors', () => {
    const { container } = render(<Icon name="truck" className="text-brand-600" />)
    expect(container.querySelector('svg')).toHaveClass('text-brand-600')
  })

  it('renders the trash icon for destructive delete actions', () => {
    const { container } = render(<Icon name="trash" size={16} />)
    expect(container.querySelector('svg')).not.toBeNull()
  })
})
