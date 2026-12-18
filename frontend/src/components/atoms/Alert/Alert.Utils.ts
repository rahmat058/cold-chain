import { cva } from 'class-variance-authority'

export const alertVariants = cva(
  'group/alert relative grid w-full gap-0.5 rounded-lg border px-4 py-3 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*="size-"])]:size-4',
  {
    variants: {
      variant: {
        default: 'border-border bg-surface text-text-primary',
        destructive: 'border-danger/30 bg-danger/5 text-danger',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)
