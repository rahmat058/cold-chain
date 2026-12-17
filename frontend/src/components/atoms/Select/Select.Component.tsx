import type { SelectHTMLAttributes } from 'react'
import { cn } from '@/utils/ClassNames.Utils'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
}

export function Select({ className, invalid = false, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'w-full cursor-pointer rounded-lg border border-slate-200 bg-surface-subtle px-3.5 py-2 text-sm text-slate-700 transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
        invalid && 'border-rose-400',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}>
      {children}
    </select>
  )
}
