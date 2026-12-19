import type { Button as ButtonPrimitive } from '@base-ui/react/button'

export type ButtonVariant =
  'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'destructive-soft' | 'destructive-text' | 'link'
export type ButtonSize = 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg'

export type ButtonProps = ButtonPrimitive.Props & {
  variant?: ButtonVariant
  size?: ButtonSize
}
