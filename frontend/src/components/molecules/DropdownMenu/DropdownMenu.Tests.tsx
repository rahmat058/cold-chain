import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './DropdownMenu.Component'

describe('DropdownMenu', () => {
  it('opens the menu from its trigger and runs the selected item', async () => {
    const onSelect = vi.fn()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger render={<button type="button">Actions</button>} />
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Fleet</DropdownMenuLabel>
            <DropdownMenuItem onClick={onSelect}>Refresh list</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
        </DropdownMenuContent>
      </DropdownMenu>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Actions' }))
    const item = await screen.findByRole('menuitem', { name: 'Refresh list' })
    expect(screen.getByText('Fleet')).toBeInTheDocument()

    await userEvent.click(item)
    expect(onSelect).toHaveBeenCalled()
  })
})
