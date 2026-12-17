import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Select } from './Select.Component'

const options = [
  { value: '', label: 'All statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
]

describe('Select', () => {
  it('renders the selected option and fires value changes', async () => {
    const handleChange = vi.fn()
    render(<Select aria-label="Status" defaultValue="AVAILABLE" onValueChange={handleChange} options={options} />)

    const trigger = screen.getByRole('combobox', { name: 'Status' })
    expect(trigger).toHaveTextContent('Available')

    await userEvent.click(trigger)
    await userEvent.click(await screen.findByRole('option', { name: 'Maintenance' }))

    expect(handleChange).toHaveBeenCalledWith('MAINTENANCE')
    expect(trigger).toHaveTextContent('Maintenance')
  })

  it('supports an empty-string option used by filter selects', async () => {
    const handleChange = vi.fn()
    render(<Select aria-label="Filter" value="" onValueChange={handleChange} options={options} />)

    const trigger = screen.getByRole('combobox', { name: 'Filter' })
    expect(trigger).toHaveTextContent('All statuses')

    await userEvent.click(trigger)
    await userEvent.click(await screen.findByRole('option', { name: 'Available' }))

    expect(handleChange).toHaveBeenCalledWith('AVAILABLE')
  })
})
