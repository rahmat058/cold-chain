import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Select } from './Select.Component'

describe('Select', () => {
  it('renders options and fires changes', async () => {
    const handleChange = vi.fn()
    render(
      <Select aria-label="Status" defaultValue="AVAILABLE" onChange={handleChange}>
        <option value="AVAILABLE">Available</option>
        <option value="MAINTENANCE">Maintenance</option>
      </Select>,
    )
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'MAINTENANCE')
    expect(handleChange).toHaveBeenCalled()
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('MAINTENANCE')
  })
})
