import { cn } from '@/utils/ClassNames.Utils'
import { alertVariants } from './Alert.Utils'
import type { AlertActionProps, AlertDescriptionProps, AlertProps, AlertTitleProps } from './Alert.Types'

export function Alert({ className, variant, ...props }: AlertProps) {
  return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
}

export function AlertTitle({ className, ...props }: AlertTitleProps) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        'font-semibold group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-text-primary',
        className,
      )}
      {...props}
    />
  )
}

export function AlertDescription({ className, ...props }: AlertDescriptionProps) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        'text-sm text-balance text-text-secondary md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-text-primary [&_p:not(:last-child)]:mb-4',
        className,
      )}
      {...props}
    />
  )
}

export function AlertAction({ className, ...props }: AlertActionProps) {
  return <div data-slot="alert-action" className={cn('absolute top-2 right-2', className)} {...props} />
}
