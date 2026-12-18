'use client'

import { Toggle as TogglePrimitive } from '@base-ui/react/toggle'
import { cn } from '@/utils/ClassNames.Utils'
import { toggleVariants } from './Toggle.Utils'
import type { ToggleProps } from './Toggle.Types'

export function Toggle({ className, variant = 'default', size = 'default', ...props }: ToggleProps) {
  return <TogglePrimitive data-slot="toggle" className={cn(toggleVariants({ variant, size, className }))} {...props} />
}
