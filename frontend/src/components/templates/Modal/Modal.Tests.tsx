import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from './Modal.Component'

describe('Modal', () => {
  it('renders a centred dialog with its title and content', () => {
    render(
      <Modal open title="Add Truck" onClose={vi.fn()}>
        <p>Form content</p>
      </Modal>,
    )

    expect(screen.getByRole('dialog', { name: 'Add Truck' })).toBeInTheDocument()
    expect(screen.getByText('Form content')).toBeInTheDocument()
  })

  it('closes with the close button and Escape key', async () => {
    const onClose = vi.fn()
    render(
      <Modal open title="Add Truck" onClose={onClose}>
        <input aria-label="Truck number" />
      </Modal>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('does not render when closed', () => {
    render(
      <Modal open={false} title="Add Truck" onClose={vi.fn()}>
        <p>Form content</p>
      </Modal>,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
