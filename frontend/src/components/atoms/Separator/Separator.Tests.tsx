import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Separator } from './Separator.Component'

describe('Separator', () => {
  it('renders a horizontal separator by default', () => {
    render(<Separator className="my-4" />)
    const separator = screen.getByRole('separator')
    expect(separator).toHaveAttribute('aria-orientation', 'horizontal')
    expect(separator).toHaveClass('h-px')
    expect(separator).toHaveClass('w-full')
    expect(separator).toHaveClass('my-4')
  })

  it('renders a vertical separator', () => {
    render(<Separator orientation="vertical" className="h-6" />)
    const separator = screen.getByRole('separator')
    expect(separator).toHaveAttribute('aria-orientation', 'vertical')
    expect(separator).toHaveClass('w-px')
    expect(separator).toHaveClass('h-6')
  })
})
