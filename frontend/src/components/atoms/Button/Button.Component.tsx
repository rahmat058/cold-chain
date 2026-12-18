'use client'

import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cn } from '@/utils/ClassNames.Utils'
import { buttonVariants } from './Button.Utils'
import type { ButtonProps } from './Button.Types'

export function Button({ className, variant = 'default', size = 'default', ...props }: ButtonProps) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
