import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Skeleton } from './Skeleton.Component'

describe('Skeleton', () => {
  it('renders a hidden animated placeholder with merged classes', () => {
    const { container } = render(<Skeleton className="h-4 w-32" />)
    const skeleton = container.firstElementChild
    expect(skeleton).toHaveAttribute('aria-hidden', 'true')
    expect(skeleton).toHaveClass('animate-pulse')
    expect(skeleton).toHaveClass('bg-surface-subtle')
    expect(skeleton).toHaveClass('motion-reduce:animate-none')
    expect(skeleton).toHaveClass('h-4')
    expect(skeleton).toHaveClass('w-32')
    expect(screen.queryByText(/./)).toBeNull()
  })
})
