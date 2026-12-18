import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DateTimePicker } from './DateTimePicker.Component'
import {
  formatDateTimePickerLabel,
  getTimeParts,
  parseDateTimeLocal,
  setDatePart,
  setTimeParts,
  toDateTimeLocal,
} from './DateTimePicker.Utils'

describe('DateTimePicker', () => {
  it('opens a shadcn calendar and selects a day while keeping the time', async () => {
    const handleChange = vi.fn()
    render(<DateTimePicker value="2026-12-17T09:30" onChange={handleChange} aria-label="Delivery deadline" />)

    await userEvent.click(screen.getByRole('button', { name: 'Delivery deadline' }))
    const grid = await screen.findByRole('grid')
    const day = within(grid)
      .getAllByRole('button')
      .find((button) => button.textContent?.trim() === '18')
    expect(day).toBeTruthy()
    if (!day) return

    await userEvent.click(day)
    expect(handleChange).toHaveBeenCalledWith('2026-12-18T09:30')
  })

  it('updates hour, minute and period from the time selects', async () => {
    const handleChange = vi.fn()
    render(<DateTimePicker value="2026-12-17T09:30" onChange={handleChange} aria-label="Delivery deadline" />)

    await userEvent.click(screen.getByRole('button', { name: 'Delivery deadline' }))

    await userEvent.click(screen.getByRole('combobox', { name: 'Hour' }))
    await userEvent.click(await screen.findByRole('option', { name: '03' }))
    expect(handleChange).toHaveBeenLastCalledWith('2026-12-17T03:30')

    await userEvent.click(screen.getByRole('combobox', { name: 'Minute' }))
    await userEvent.click(await screen.findByRole('option', { name: '45' }))
    expect(handleChange).toHaveBeenLastCalledWith('2026-12-17T09:45')

    await userEvent.click(screen.getByRole('combobox', { name: 'Period' }))
    await userEvent.click(await screen.findByRole('option', { name: 'PM' }))
    expect(handleChange).toHaveBeenLastCalledWith('2026-12-17T21:30')
  })

  it('emits an empty value when cleared', async () => {
    const handleChange = vi.fn()
    render(<DateTimePicker value="2026-12-17T09:30" onChange={handleChange} aria-label="Delivery deadline" />)

    await userEvent.click(screen.getByRole('button', { name: 'Delivery deadline' }))
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(handleChange).toHaveBeenCalledWith('')
  })
})

describe('DateTimePicker utils', () => {
  const date = new Date(2026, 11, 17, 9, 30)

  it('round-trips datetime-local values and converts 12-hour time parts', () => {
    expect(toDateTimeLocal(date)).toBe('2026-12-17T09:30')
    expect(parseDateTimeLocal('2026-12-17T09:30')?.getTime()).toBe(date.getTime())
    expect(getTimeParts(date)).toEqual({ hour: '09', minute: '30', period: 'AM' })

    expect(toDateTimeLocal(setTimeParts(date, { hour: '12', minute: '05', period: 'AM' }))).toBe('2026-12-17T00:05')
    expect(toDateTimeLocal(setTimeParts(date, { hour: '12', minute: '05', period: 'PM' }))).toBe('2026-12-17T12:05')
    expect(toDateTimeLocal(setTimeParts(date, { hour: '01', minute: '05', period: 'PM' }))).toBe('2026-12-17T13:05')
    expect(toDateTimeLocal(setDatePart(date, new Date(2026, 11, 18)))).toBe('2026-12-18T09:30')
  })

  it('rejects malformed or impossible datetime-local values', () => {
    expect(parseDateTimeLocal('')).toBeNull()
    expect(parseDateTimeLocal('not-a-date')).toBeNull()
    expect(parseDateTimeLocal('2026-13-40T25:99')).toBeNull()
  })

  it('formats a readable picker label', () => {
    const label = formatDateTimePickerLabel(date)
    expect(label).toContain('Dec 17, 2026')
    expect(label).toContain('09:30')
  })
})
