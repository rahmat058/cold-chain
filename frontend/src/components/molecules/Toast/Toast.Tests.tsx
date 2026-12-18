import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Toaster, ToastIcon } from './Toast.Component'
import { createToastManager } from './Toast.Utils'

describe('Toast', () => {
  it('renders children inside the toast provider and exposes the manager helpers', () => {
    render(
      <Toaster>
        <button type="button">Console action</button>
      </Toaster>,
    )
    expect(screen.getByRole('button', { name: 'Console action' })).toBeInTheDocument()
    expect(typeof createToastManager).toBe('function')
  })

  it('renders a status icon for each toast type', () => {
    const { container } = render(
      <>
        <ToastIcon type="success" />
        <ToastIcon type="error" />
        <ToastIcon type="loading" />
        <ToastIcon type="custom" />
      </>,
    )
    expect(container.querySelector('[data-slot="toast-icon"]')).not.toBeNull()
    expect(container.querySelectorAll('[data-slot="toast-icon"]')).toHaveLength(3)
  })
})
