import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Switch } from './Switch.Component'

describe('Switch', () => {
  it('toggles its checked state', async () => {
    render(<Switch aria-label="Enable alerts" />)
    const control = screen.getByRole('switch', { name: 'Enable alerts' })
    expect(control).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(control)
    expect(control).toHaveAttribute('aria-checked', 'true')
  })
})
