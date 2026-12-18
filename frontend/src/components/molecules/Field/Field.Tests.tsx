import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from './Field.Component'

describe('Field', () => {
  it('associates a field label, description and error message', () => {
    render(
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="truck-number">Truck number</FieldLabel>
          <FieldContent>
            <input id="truck-number" />
            <FieldDescription>Unique fleet identifier</FieldDescription>
          </FieldContent>
          <FieldError errors={[{ message: 'Required' }]} />
        </Field>
      </FieldGroup>,
    )

    expect(screen.getByRole('group')).toBeInTheDocument()
    expect(screen.getByLabelText('Truck number')).toBeInTheDocument()
    expect(screen.getByText('Unique fleet identifier')).toHaveClass('text-text-secondary')
    expect(screen.getByRole('alert')).toHaveTextContent('Required')
  })

  it('renders a field set, legend and separator', () => {
    render(
      <FieldSet>
        <FieldLegend>Temperature zones</FieldLegend>
        <FieldSeparator>or</FieldSeparator>
      </FieldSet>,
    )
    expect(screen.getByText('Temperature zones')).toHaveClass('text-text-primary')
    expect(screen.getByRole('separator')).toBeInTheDocument()
    expect(screen.getByText('or')).toHaveClass('bg-surface')
  })
})
