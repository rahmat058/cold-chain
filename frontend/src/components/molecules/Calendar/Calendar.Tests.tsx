import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Calendar } from './Calendar.Component'

describe('Calendar', () => {
  it('renders the month grid with the selected day', () => {
    render(
      <Calendar
        mode="single"
        defaultMonth={new Date(2026, 11, 1)}
        selected={new Date(2026, 11, 18)}
        aria-label="Delivery date"
      />,
    )

    expect(screen.getByRole('grid')).toBeInTheDocument()
    const selectedDay = document.querySelector('[data-selected-single="true"]')
    expect(selectedDay).not.toBeNull()
    expect(selectedDay).toHaveTextContent('18')
  })
})
