import type { TextareaHTMLAttributes } from 'react'
import { cn } from '@/utils/ClassNames.Utils'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
}

export function Textarea({ className, invalid = false, rows = 3, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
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
