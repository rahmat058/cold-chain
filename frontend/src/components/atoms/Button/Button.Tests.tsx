import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './Button.Component'

describe('Button', () => {
  it('renders the default primary variant and calls onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toHaveClass('bg-brand-600')
    expect(button).toHaveClass('text-text-on-brand')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('supports secondary, ghost and danger variants plus sizes', () => {
    render(
      <>
        <Button variant="secondary" size="sm">
          Cancel
        </Button>
        <Button variant="ghost">Login</Button>
        <Button variant="danger" size="lg">
          Delete
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('text-brand-600')
    expect(screen.getByRole('button', { name: 'Login' })).toHaveClass('bg-transparent')
    const dangerButton = screen.getByRole('button', { name: 'Delete' })
    expect(dangerButton).toHaveClass('text-danger')
    expect(dangerButton).toHaveClass('border-danger/40')
    expect(dangerButton).toHaveClass('hover:shadow-danger')
  })

  it('renders the disabled state', () => {
    render(<Button disabled>Disabled</Button>)
    expect(screen.getByRole('button', { name: 'Disabled' })).toBeDisabled()
  })
})
