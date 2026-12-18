import { Label } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { FormFieldProps } from './FormField.Types'

export function FormField({ label, htmlFor, error, hint, className, children }: FormFieldProps) {
  return (
    <div className={cn('flex flex-col', className)}>
      <Label htmlFor={htmlFor} className="mb-1.5 block text-xs leading-normal font-medium text-text-secondary">
        {label}
      </Label>
      {children}
      {hint ? <p className="mt-1 mb-0 text-2xs text-text-muted">{hint}</p> : null}
      {error ? (
        <p className="mt-1 mb-0 text-2xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
