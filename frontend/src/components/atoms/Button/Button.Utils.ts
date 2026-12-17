import { cn } from '@/utils/ClassNames.Utils'
import type { ButtonSize, ButtonVariant } from './Button.Types'

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'border border-transparent bg-brand-600 text-text-on-brand hover:bg-brand-700',
  secondary: 'border border-brand-600/40 bg-white/90 text-brand-600 hover:bg-white',
  ghost: 'border border-transparent bg-transparent text-text-primary hover:text-brand-600',
  danger: 'border border-danger/40 bg-white/90 text-danger hover:border-danger hover:bg-rose-50 hover:shadow-danger',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'rounded-lg px-3 py-1.5 text-xs',
  md: 'rounded-lg px-6 py-2.5 text-sm',
  lg: 'rounded-xl px-6 py-3 text-sm',
}

export function buttonClassName(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(
    'inline-flex cursor-pointer items-center justify-center gap-2 font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-55',
    variantClasses[variant],
    sizeClasses[size],
    className,
  )
}
