import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormField } from './FormField.Component'

describe('FormField', () => {
  it('associates the label with the control and shows hint and error', () => {
    render(
      <FormField label="Truck number" htmlFor="truck-number" hint="Unique fleet identifier" error="Required">
        <input id="truck-number" />
      </FormField>,
    )
    expect(screen.getByLabelText('Truck number')).toBeInTheDocument()
    expect(screen.getByText('Unique fleet identifier')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Required')
  })
})
