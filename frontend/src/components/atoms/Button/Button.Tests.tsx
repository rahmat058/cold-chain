import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './Button.Component'

describe('Button', () => {
  it('renders the default variant and calls onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toHaveClass('bg-brand-600')
    expect(button).toHaveClass('text-text-on-brand')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('supports secondary, ghost and destructive variants plus sizes', () => {
    render(
      <>
        <Button variant="secondary" size="sm">
          Cancel
        </Button>
        <Button variant="ghost">Login</Button>
        <Button variant="destructive" size="lg">
          Delete
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('text-brand-600')
    expect(screen.getByRole('button', { name: 'Login' })).toHaveClass('bg-transparent')
    const destructiveButton = screen.getByRole('button', { name: 'Delete' })
    expect(destructiveButton).toHaveClass('text-danger')
    expect(destructiveButton).toHaveClass('border-danger/40')
    expect(destructiveButton).toHaveClass('hover:shadow-danger')
  })

  it('supports soft outline and text danger variants', () => {
    render(
      <>
        <Button variant="destructive-soft">Reset</Button>
        <Button variant="destructive-text">Remove</Button>
      </>,
    )
    const resetButton = screen.getByRole('button', { name: 'Reset' })
    expect(resetButton).toHaveClass('border-danger/30')
    expect(resetButton).toHaveClass('bg-rose-50')
    expect(resetButton).toHaveClass('text-danger')
    const removeButton = screen.getByRole('button', { name: 'Remove' })
    expect(removeButton).toHaveClass('border-transparent')
    expect(removeButton).toHaveClass('bg-transparent')
    expect(removeButton).toHaveClass('text-danger')
  })

  it('renders the disabled state', () => {
    render(<Button disabled>Disabled</Button>)
    expect(screen.getByRole('button', { name: 'Disabled' })).toBeDisabled()
  })
})
