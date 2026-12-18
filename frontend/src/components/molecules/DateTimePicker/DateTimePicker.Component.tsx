'use client'

import { useState } from 'react'
import { Button, Icon, Select, type SelectOption } from '@/components/atoms'
import { Calendar } from '@/components/molecules/Calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/molecules/Popover'
import { cn } from '@/utils/ClassNames.Utils'
import {
  formatDateTimePickerLabel,
  getTimeParts,
  parseDateTimeLocal,
  setDatePart,
  setTimeParts,
  startOfDay,
  toDateTimeLocal,
} from './DateTimePicker.Utils'
import type { DateTimeParts, DateTimePickerProps } from './DateTimePicker.Types'

const HOUR_OPTIONS: SelectOption[] = Array.from({ length: 12 }, (_, index) => {
  const value = String(index + 1).padStart(2, '0')
  return { value, label: value }
})

const MINUTE_OPTIONS: SelectOption[] = Array.from({ length: 60 }, (_, index) => {
  const value = String(index).padStart(2, '0')
  return { value, label: value }
})

const PERIOD_OPTIONS: SelectOption[] = [
  { value: 'AM', label: 'AM' },
  { value: 'PM', label: 'PM' },
]

export function DateTimePicker({
  id,
  value = '',
  onChange,
  onBlur,
  disabled = false,
  invalid = false,
  placeholder = 'Select date & time',
  className,
  ...ariaProps
}: DateTimePickerProps) {
  const [open, setOpen] = useState(false)
  const selected = parseDateTimeLocal(value)
  const anchorDate = selected ?? startOfDay(new Date())
  const time = getTimeParts(anchorDate)

  const commit = (next: Date) => onChange?.(toDateTimeLocal(next))

  const handleDateSelect = (day: Date | undefined) => {
    if (!day) return
    commit(setDatePart(anchorDate, day))
  }

  const handleTimeSelect = (next: Partial<DateTimeParts>) => {
    commit(setTimeParts(anchorDate, { ...time, ...next }))
  }

  const handleClear = () => {
    onChange?.('')
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (!disabled) setOpen(nextOpen)
      }}>
      <PopoverTrigger
        disabled={disabled}
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            data-empty={!selected}
            disabled={disabled}
            onBlur={onBlur}
            aria-label={ariaProps['aria-label']}
            aria-labelledby={ariaProps['aria-labelledby']}
            aria-invalid={invalid || undefined}
            className={cn(
              'h-9 w-full justify-between border-border bg-surface-subtle px-3.5 py-2 font-normal hover:bg-surface-subtle',
              'data-[empty=true]:text-text-muted',
              invalid && 'border-danger hover:border-danger',
              className,
            )}>
            <span className="flex min-w-0 items-center gap-2">
              <Icon name="calendar" size={16} className="text-text-muted" />
              <span className="truncate">{selected ? formatDateTimePickerLabel(selected) : placeholder}</span>
            </span>
            <Icon name="chevron-down" size={16} className="text-text-muted" />
          </Button>
        }
      />
      <PopoverContent align="start" sideOffset={6} className="w-auto gap-0 overflow-hidden p-0">
        <Calendar
          mode="single"
          selected={selected ?? undefined}
          defaultMonth={anchorDate}
          onSelect={handleDateSelect}
          className="w-full p-3 pb-2"
        />
        <div className="border-t border-border px-3 py-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-text-secondary">
            <Icon name="clock" size={14} />
            <span>Time</span>
            <span className="ml-auto font-mono text-2xs text-text-muted">
              {time.hour}:{time.minute} {time.period}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Select
              aria-label="Hour"
              value={time.hour}
              onValueChange={(nextHour) => handleTimeSelect({ hour: nextHour })}
              options={HOUR_OPTIONS}
              className="w-full px-2 py-1 text-xs data-[size=default]:h-8"
            />
            <Select
              aria-label="Minute"
              value={time.minute}
              onValueChange={(nextMinute) => handleTimeSelect({ minute: nextMinute })}
              options={MINUTE_OPTIONS}
              className="w-full px-2 py-1 text-xs data-[size=default]:h-8"
            />
            <Select
              aria-label="Period"
              value={time.period}
              onValueChange={(nextPeriod) => handleTimeSelect({ period: nextPeriod === 'PM' ? 'PM' : 'AM' })}
              options={PERIOD_OPTIONS}
              className="w-full px-2 py-1 text-xs data-[size=default]:h-8"
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2.5">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="px-2.5 text-text-secondary"
              onClick={handleClear}>
              Clear
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="px-2.5 text-text-secondary"
              onClick={() => commit(setDatePart(anchorDate, new Date()))}>
              Today
            </Button>
          </div>
          <Button type="button" variant="secondary" size="sm" className="px-3" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
