export interface DateTimePickerProps {
  id?: string
  value?: string
  onChange?: (value: string) => void
  onBlur?: () => void
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
}

export interface DateTimeParts {
  hour: string
  minute: string
  period: 'AM' | 'PM'
}
