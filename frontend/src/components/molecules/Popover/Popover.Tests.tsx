import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from './Popover.Component'

describe('Popover', () => {
  it('opens the popover content from its trigger', async () => {
    render(
      <Popover>
        <PopoverTrigger render={<button type="button">Open filters</button>} />
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Filters</PopoverTitle>
            <PopoverDescription>Refine the fleet list.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open filters' }))
    expect(await screen.findByText('Filters')).toBeInTheDocument()
    expect(screen.getByText('Refine the fleet list.')).toHaveClass('text-text-secondary')
  })
})
