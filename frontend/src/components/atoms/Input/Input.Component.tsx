'use client'

import { Input as InputPrimitive } from '@base-ui/react/input'
import { cn } from '@/utils/ClassNames.Utils'
import type { InputProps } from './Input.Types'

export function Input({ className, type, invalid, ...props }: InputProps) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        'h-9 w-full min-w-0 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-sm text-text-primary transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-text-primary placeholder:text-text-muted focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20',
        className,
      )}
      {...props}
      aria-invalid={invalid ? true : props['aria-invalid']}
    />
  )
}
