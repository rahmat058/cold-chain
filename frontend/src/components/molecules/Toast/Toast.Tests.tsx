import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Toaster, ToastIcon } from './Toast.Component'
import { createToastManager, notifyDanger, notifySuccess, toast } from './Toast.Utils'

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
        <ToastIcon type="info" />
        <ToastIcon type="warning" />
        <ToastIcon type="danger" />
        <ToastIcon type="error" />
        <ToastIcon type="loading" />
        <ToastIcon type="custom" />
      </>,
    )
    expect(container.querySelector('[data-slot="toast-icon"]')).not.toBeNull()
    expect(container.querySelectorAll('[data-slot="toast-icon"]')).toHaveLength(6)
    expect(container.querySelector('[data-tone="success"]')).not.toBeNull()
    expect(container.querySelector('[data-tone="info"]')).not.toBeNull()
    expect(container.querySelector('[data-tone="warning"]')).not.toBeNull()
    expect(container.querySelectorAll('[data-tone="danger"]')).toHaveLength(2)
  })

  it('shows success and danger notifications in the toaster', async () => {
    render(
      <Toaster>
        <div />
      </Toaster>,
    )

    notifySuccess('Truck created', 'TRUCK-010 was created successfully.')
    notifyDanger('Unable to save truck', 'Invalid payload.')

    expect(await screen.findByText('Truck created')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-010 was created successfully.')).toBeInTheDocument()
    expect(screen.getAllByText('Unable to save truck').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Invalid payload.').length).toBeGreaterThan(0)

    toast.close()
  })
})
