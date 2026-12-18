import type { SelectOption } from './Select.Types'

export const EMPTY_VALUE = '__empty__'

export function toInternalValue(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  return value === '' ? EMPTY_VALUE : value
}

export function toPublicValue(value: string | null | undefined): string {
  if (value === null || value === undefined || value === EMPTY_VALUE) return ''
  return value
}

export function normalizeOptions(options: SelectOption[]): SelectOption[] {
  return options.map((option) => ({
    ...option,
    value: option.value === '' ? EMPTY_VALUE : option.value,
  }))
}
