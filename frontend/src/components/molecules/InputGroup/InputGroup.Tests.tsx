import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText } from './InputGroup.Component'

describe('InputGroup', () => {
  it('renders an input with addon and action and focuses the input from the addon', async () => {
    render(
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="API URL" placeholder="api.example.com" />
        <InputGroupButton aria-label="Clear">x</InputGroupButton>
      </InputGroup>,
    )

    const input = screen.getByRole('textbox', { name: 'API URL' })
    expect(screen.getByText('https://').parentElement).toHaveClass('text-text-secondary')
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument()

    input.blur()
    await userEvent.click(screen.getByText('https://'))
    expect(input).toHaveFocus()
  })
})
