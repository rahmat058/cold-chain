import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from './ConfirmDialog.Component'

describe('ConfirmDialog', () => {
  it('calls onConfirm and renders the destructive confirm action', async () => {
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    render(
      <ConfirmDialog
        open
        title="Delete truck TRUCK-001?"
        description="This permanently deletes the truck and its allocations."
        confirmLabel="Delete truck"
        pending={false}
        error={null}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'Delete truck TRUCK-001?' })).toBeInTheDocument()
    expect(screen.getByText('This permanently deletes the truck and its allocations.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Delete truck' }))
    expect(onConfirm).toHaveBeenCalledOnce()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('disables both actions and prevents closing while pending', async () => {
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    render(
      <ConfirmDialog
        open
        title="Delete rescue plan?"
        description="This cannot be undone."
        confirmLabel="Delete rescue plan"
        pending
        error={null}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    expect(screen.getByRole('button', { name: 'Delete rescue plan' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('keeps the dialog open and shows a plain-language error on failure', () => {
    render(
      <ConfirmDialog
        open
        title="Delete emergency?"
        description="This deletes the emergency report and its rescue plans."
        confirmLabel="Delete emergency"
        pending={false}
        error="The emergency is already dispatched and cannot be deleted."
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('The emergency is already dispatched and cannot be deleted.')
    expect(screen.getByRole('dialog', { name: 'Delete emergency?' })).toBeInTheDocument()
  })
})
