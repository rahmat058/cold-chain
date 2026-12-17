import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input } from './Input.Component'

describe('Input', () => {
  it('renders and forwards changes', async () => {
    const onChange = vi.fn()
    render(<Input aria-label="Truck number" onChange={onChange} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Truck number' }), 'TRUCK-010')
    expect(onChange).toHaveBeenCalled()
  })

  it('marks invalid inputs', () => {
    render(<Input aria-label="Capacity" invalid />)
    expect(screen.getByRole('textbox', { name: 'Capacity' })).toHaveAttribute('aria-invalid', 'true')
  })
})
