import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from './Sheet.Component'

describe('Sheet', () => {
  it('opens a side sheet from its trigger', async () => {
    render(
      <Sheet>
        <SheetTrigger render={<button type="button">Open menu</button>} />
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Move between console sections.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(await screen.findByText('Navigation')).toBeInTheDocument()
    expect(screen.getByText('Move between console sections.')).toHaveClass('text-text-secondary')
  })
})
