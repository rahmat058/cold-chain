import { cn } from '@/utils/ClassNames.Utils'
import type { ButtonSize, ButtonVariant } from './Button.Types'

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-text-on-brand hover:bg-brand-700',
  secondary: 'border-brand-500/30 bg-surface text-brand-600 hover:border-brand-500 hover:bg-brand-50',
  ghost: 'bg-transparent text-text-primary hover:text-brand-600',
  danger: 'bg-danger text-text-on-brand hover:brightness-90',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3 text-sm',
  md: 'min-h-10 px-4 text-md',
  lg: 'min-h-11 px-5 text-md',
}

export function buttonClassName(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-transparent font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-55',
    variantClasses[variant],
    sizeClasses[size],
    className,
  )
}
