import { cn } from '@/utils/ClassNames.Utils'
import type { FormFieldProps } from './FormField.Types'

export function FormField({ label, htmlFor, error, hint, className, children }: FormFieldProps) {
  return (
    <div className={cn('flex flex-col', className)}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-slate-600">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1 mb-0 text-2xs text-slate-400">{hint}</p> : null}
      {error ? (
        <p className="mt-1 mb-0 text-2xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
