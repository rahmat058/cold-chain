import type { ComponentProps } from 'react'
import type { DayButton } from 'react-day-picker'
import type { DayPicker, Locale } from 'react-day-picker'
import type { ButtonVariant } from '@/components/atoms'

export type CalendarProps = ComponentProps<typeof DayPicker> & {
  buttonVariant?: ButtonVariant
}

export type CalendarDayButtonProps = ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }
