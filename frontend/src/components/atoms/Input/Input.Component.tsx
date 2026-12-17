import type { InputHTMLAttributes } from 'react'
import { cn } from '@/utils/ClassNames.Utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export function Input({ className, invalid = false, ...props }: InputProps) {
  return (
    <input
      className={cn(
        'w-full rounded-lg border border-slate-200 bg-surface-subtle px-3.5 py-2 text-sm text-slate-700 transition-all placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
        invalid && 'border-rose-400',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}
