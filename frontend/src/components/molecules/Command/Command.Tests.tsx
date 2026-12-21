import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from './Command.Component'

describe('Command', () => {
  it('renders a searchable command list and shows the empty state for no matches', async () => {
    render(
      <Command>
        <CommandInput placeholder="Search actions..." aria-label="Search actions" />
        <CommandList>
          <CommandEmpty>No results</CommandEmpty>
          <CommandGroup heading="Quick actions">
            <CommandItem>Open dashboard</CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>,
    )

    const input = screen.getByRole('combobox')
    expect(input).toHaveAttribute('aria-label', 'Search actions')
    expect(screen.getByText('Quick actions')).toBeInTheDocument()
    expect(screen.getByText('Open dashboard')).toBeInTheDocument()

    await userEvent.type(input, 'zzz')
    expect(await screen.findByText('No results')).toBeInTheDocument()
  })

  it('centers the command dialog with a scrollable list', () => {
    render(
      <CommandDialog open title="Search" description="Search everything">
        <Command>
          <CommandList>
            <CommandGroup heading="Results">
              <CommandItem value="one">One</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>,
    )

    const popup = document.querySelector('[data-slot="command-dialog-content"]')
    expect(popup).toHaveClass('top-1/2', '-translate-x-1/2', '-translate-y-1/2')
    expect(document.querySelector('[data-slot="command-list"]')).toHaveClass('overflow-y-auto', 'max-h-80')
  })
})
