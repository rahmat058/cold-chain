import { cva } from 'class-variance-authority'
import type { BadgeTone } from './Badge.Types'

export const badgeBaseClassName =
  'group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full px-2.5 py-1 text-2xs leading-tight font-semibold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 [&>svg]:pointer-events-none [&>svg]:size-3'

export const badgeVariants = cva(badgeBaseClassName, {
  variants: {
    variant: {
      default: 'bg-brand-600 text-text-on-brand',
      secondary: 'bg-surface-subtle text-text-secondary',
      destructive: 'bg-danger/10 text-danger',
      outline: 'border border-border bg-surface text-text-primary',
      ghost: 'hover:bg-surface-subtle hover:text-text-secondary',
      link: 'text-brand-600 underline-offset-4 hover:underline',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

export const badgeToneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  danger: 'bg-rose-50 text-rose-600',
  info: 'bg-blue-50 text-blue-600',
}
