import type { Toggle as TogglePrimitive } from '@base-ui/react/toggle'

export type ToggleVariant = 'default' | 'outline'
export type ToggleSize = 'default' | 'sm' | 'lg'

export type ToggleProps = TogglePrimitive.Props & {
  variant?: ToggleVariant
  size?: ToggleSize
}
