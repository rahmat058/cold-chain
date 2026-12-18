import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Label } from './Label.Component'

describe('Label', () => {
  it('associates the label text with its control', () => {
    render(
      <>
        <Label htmlFor="truck-search">Search</Label>
        <input id="truck-search" />
      </>,
    )
    const label = screen.getByText('Search')
    expect(label).toHaveClass('text-sm')
    expect(label).toHaveClass('font-medium')
    expect(label).toHaveClass('text-text-primary')
    expect(screen.getByLabelText('Search')).toBeInTheDocument()
  })
})
