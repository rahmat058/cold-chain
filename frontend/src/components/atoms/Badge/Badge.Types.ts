import type { ReactNode } from 'react'
import type { useRender } from '@base-ui/react/use-render'

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'
export type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost' | 'link'

export type BadgeProps = useRender.ComponentProps<'span'> & {
  label?: ReactNode
  tone?: BadgeTone
  variant?: BadgeVariant
}
