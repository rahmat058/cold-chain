import type { ComponentProps } from 'react'

export type AlertVariant = 'default' | 'destructive'

export type AlertProps = ComponentProps<'div'> & {
  variant?: AlertVariant
}
export type AlertTitleProps = ComponentProps<'div'>
export type AlertDescriptionProps = ComponentProps<'div'>
export type AlertActionProps = ComponentProps<'div'>
