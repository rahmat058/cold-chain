'use client'

import { cn } from '@/utils/ClassNames.Utils'
import type { TextareaProps } from './Textarea.Types'

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-16 w-full rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-sm text-text-primary transition-colors outline-none placeholder:text-text-muted focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20',
        className,
      )}
      {...props}
      aria-invalid={invalid ? true : props['aria-invalid']}
    />
  )
}
