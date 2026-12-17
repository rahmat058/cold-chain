import { cn } from '@/utils/ClassNames.Utils'
import type { ButtonProps, ButtonVariant } from './Button.Types'

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-text-on-brand hover:bg-brand-700',
  secondary: 'border-border bg-surface text-text-primary hover:border-brand-500',
  danger: 'bg-danger text-text-on-brand hover:brightness-90',
}

export function Button({ variant = 'primary', type = 'button', className, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-transparent px-4 text-md font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-55',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  )
}
