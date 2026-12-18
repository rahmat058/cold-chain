import type { DateTimeParts } from './DateTimePicker.Types'

const padTwo = (value: number) => String(value).padStart(2, '0')

export function parseDateTimeLocal(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim())
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const date = new Date(year, month, day, hour, minute, 0, 0)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null
  }

  return date
}

export function toDateTimeLocal(date: Date): string {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}T${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`
}

export function formatDateTimePickerLabel(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

export function setDatePart(base: Date, day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), base.getHours(), base.getMinutes(), 0, 0)
}

export function getTimeParts(date: Date): DateTimeParts {
  const hours24 = date.getHours()
  const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12

  return {
    hour: padTwo(hour12),
    minute: padTwo(date.getMinutes()),
    period: hours24 >= 12 ? 'PM' : 'AM',
  }
}

export function setTimeParts(date: Date, parts: DateTimeParts): Date {
  const hour12 = Number(parts.hour)
  let hours24: number

  if (parts.period === 'PM') {
    hours24 = hour12 === 12 ? 12 : hour12 + 12
  } else {
    hours24 = hour12 === 12 ? 0 : hour12
  }

  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours24, Number(parts.minute), 0, 0)
}
