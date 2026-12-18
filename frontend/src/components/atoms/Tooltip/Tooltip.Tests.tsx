import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Tooltip, TooltipProvider, TooltipTrigger } from './Tooltip.Component'

describe('Tooltip', () => {
  it('renders the trigger inside the tooltip provider', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger render={<button type="button">Info</button>} />
        </Tooltip>
      </TooltipProvider>,
    )
    const trigger = screen.getByText('Info').closest('button')
    expect(trigger).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Info' })).toBeInTheDocument()
  })
})
