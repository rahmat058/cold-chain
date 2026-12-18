import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toggle } from './Toggle.Component'

describe('Toggle', () => {
  it('renders an accessible toggle with outline styling and toggles pressed state', async () => {
    render(
      <Toggle variant="outline" size="sm" aria-label="Notifications">
        Bell
      </Toggle>,
    )
    const toggle = screen.getByRole('button', { name: 'Notifications' })
    expect(toggle).toHaveClass('border-border')
    expect(toggle).toHaveClass('text-xs')

    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
  })
})
