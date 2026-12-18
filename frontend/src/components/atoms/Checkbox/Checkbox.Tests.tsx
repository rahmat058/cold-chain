import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Checkbox } from './Checkbox.Component'

describe('Checkbox', () => {
  it('toggles its checked state', async () => {
    render(<Checkbox aria-label="Accept terms" />)
    const checkbox = screen.getByRole('checkbox', { name: 'Accept terms' })
    expect(checkbox).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(checkbox)
    expect(checkbox).toHaveAttribute('aria-checked', 'true')
  })
})
