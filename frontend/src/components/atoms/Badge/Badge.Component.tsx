'use client'

import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cn } from '@/utils/ClassNames.Utils'
import { badgeBaseClassName, badgeToneClasses, badgeVariants } from './Badge.Utils'
import type { BadgeProps } from './Badge.Types'

export function Badge({ className, label, tone, variant, render, ...props }: BadgeProps) {
  const usesTone = variant === undefined && (tone !== undefined || label !== undefined)
  const displayClassName = usesTone
    ? cn(badgeBaseClassName, badgeToneClasses[tone ?? 'neutral'], className)
    : cn(badgeVariants({ variant }), className)
  const contentProps = label !== undefined ? { children: label } : {}

  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>({ className: displayClassName, ...contentProps }, props),
    render,
    state: {
      slot: 'badge',
      variant,
      tone,
    },
  })
}
