'use client'

import * as RadixSelect from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/utils/ClassNames.Utils'
import type { SelectOption, SelectProps } from './Select.Types'

const EMPTY_VALUE = '__empty__'

function toInternalValue(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  return value === '' ? EMPTY_VALUE : value
}

function toPublicValue(value: string): string {
  return value === EMPTY_VALUE ? '' : value
}

function normalizeOptions(options: SelectOption[]): SelectOption[] {
  return options.map((option) => ({
    ...option,
    value: option.value === '' ? EMPTY_VALUE : option.value,
  }))
}

export function Select({
  id,
  value,
  defaultValue,
  onValueChange,
  options,
  placeholder,
  disabled = false,
  invalid = false,
  className,
  name,
  ...ariaProps
}: SelectProps) {
  const normalizedOptions = normalizeOptions(options)

  return (
    <RadixSelect.Root
      value={toInternalValue(value)}
      defaultValue={toInternalValue(defaultValue)}
      onValueChange={(nextValue) => onValueChange?.(toPublicValue(nextValue))}
      disabled={disabled}
      name={name}>
      <RadixSelect.Trigger
        id={id}
        aria-invalid={invalid || undefined}
        aria-label={ariaProps['aria-label']}
        aria-labelledby={ariaProps['aria-labelledby']}
        className={cn(
          'inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-surface-subtle px-3.5 py-2 text-left text-sm text-slate-700 transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 data-[placeholder]:text-slate-400 data-[state=open]:border-brand-500 data-[state=open]:ring-2 data-[state=open]:ring-brand-500/20',
          invalid && 'border-rose-400',
          className,
        )}>
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon asChild>
          <ChevronDown size={16} strokeWidth={2} className="shrink-0 text-slate-400" aria-hidden="true" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>

      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[60] max-h-[min(320px,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 text-sm text-slate-700 shadow-popover">
          <RadixSelect.ScrollUpButton className="flex cursor-default items-center justify-center py-1 text-slate-400">
            <ChevronUp size={14} strokeWidth={2} aria-hidden="true" />
          </RadixSelect.ScrollUpButton>
          <RadixSelect.Viewport className="p-0">
            {normalizedOptions.map((option) => (
              <RadixSelect.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="relative flex cursor-pointer scroll-my-1 items-center rounded-lg py-2 pr-8 pl-3 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-brand-50 data-[highlighted]:text-brand-700 data-[state=checked]:font-semibold data-[state=checked]:text-brand-700">
                <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator className="absolute right-2 inline-flex items-center">
                  <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
          <RadixSelect.ScrollDownButton className="flex cursor-default items-center justify-center py-1 text-slate-400">
            <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
          </RadixSelect.ScrollDownButton>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  )
}
