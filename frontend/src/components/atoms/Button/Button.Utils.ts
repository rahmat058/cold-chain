import { cva } from 'class-variance-authority'
import { cn } from '@/utils/ClassNames.Utils'
import type { ButtonSize, ButtonVariant } from './Button.Types'

export const buttonVariants = cva(
  'group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border bg-clip-padding font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-danger [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-brand-600 text-text-on-brand hover:bg-brand-700',
        outline: 'border-border bg-surface text-text-primary hover:bg-surface-subtle',
        secondary: 'border-brand-600/40 bg-surface text-brand-600 hover:bg-brand-50',
        ghost: 'border-transparent bg-transparent text-text-primary hover:bg-surface-subtle',
        destructive: 'border-danger/40 bg-surface text-danger hover:border-danger hover:bg-rose-50 hover:shadow-danger',
        'destructive-soft': 'border-danger/30 bg-rose-50 text-danger hover:border-danger/50 hover:bg-rose-100',
        'destructive-text': 'border-transparent bg-transparent text-danger hover:bg-rose-50',
        link: 'border-transparent bg-transparent text-brand-600 underline-offset-4 hover:underline',
      },
      size: {
        default: 'rounded-lg px-6 py-2.5 text-sm',
        xs: 'h-6 gap-1 rounded-md px-2 text-xs',
        sm: 'rounded-lg px-3 py-1.5 text-xs',
        lg: 'rounded-xl px-6 py-3 text-sm',
        icon: 'size-8 rounded-lg',
        'icon-xs': 'size-6 rounded-md',
        'icon-sm': 'size-7 rounded-lg',
        'icon-lg': 'size-9 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export function buttonClassName(variant: ButtonVariant = 'default', size: ButtonSize = 'default', className?: string) {
  return cn(buttonVariants({ variant, size }), className)
}
