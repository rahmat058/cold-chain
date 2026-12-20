import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './Dialog.Component'

describe('Dialog', () => {
  it('opens a titled dialog from its trigger', async () => {
    render(
      <Dialog>
        <DialogTrigger render={<button type="button">Open dialog</button>} />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New booking</DialogTitle>
            <DialogDescription>Allocate pallet slots atomically.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button type="button">Save</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open dialog' }))
    expect(await screen.findByText('New booking')).toBeInTheDocument()
    expect(screen.getByText('Allocate pallet slots atomically.')).toHaveClass('text-text-secondary')
  })

  it('forwards a custom overlay class to the dialog overlay', () => {
    render(
      <Dialog open>
        <DialogContent overlayClassName="bg-navy-950/75">
          <DialogTitle>Video demo</DialogTitle>
          <DialogDescription>Walkthrough content.</DialogDescription>
        </DialogContent>
      </Dialog>,
    )

    expect(screen.getByRole('dialog', { name: 'Video demo' })).toBeInTheDocument()
    expect(document.querySelector('[data-slot="dialog-overlay"]')).toHaveClass('bg-navy-950/75')
  })
})
