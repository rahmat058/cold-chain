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
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('supports secondary and danger variants plus sizes', () => {
    render(
      <>
        <Button variant="secondary" size="sm">
          Cancel
        </Button>
        <Button variant="danger" size="lg">
          Delete
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('border-border')
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('bg-danger')
  })

  it('renders the disabled state', () => {
    render(<Button disabled>Disabled</Button>)
    expect(screen.getByRole('button', { name: 'Disabled' })).toBeDisabled()
  })
})
