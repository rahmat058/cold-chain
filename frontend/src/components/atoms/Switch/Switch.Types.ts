import type { Switch as SwitchPrimitive } from '@base-ui/react/switch'

export type SwitchSize = 'sm' | 'default'

export type SwitchProps = SwitchPrimitive.Root.Props & {
  size?: SwitchSize
}
