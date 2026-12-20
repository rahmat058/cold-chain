'use client'

import type { CSSProperties } from 'react'
import { m } from 'motion/react'
import { cn } from '@/utils/ClassNames.Utils'
import { motionSpring } from '@/styles/tokens'
import type { LandingBarProps } from './LandingMotion.Types'

export function LandingBar({ value, className, delay = 0 }: LandingBarProps) {
  return (
    <m.div
      aria-hidden="true"
      data-motion-bar=""
      className={cn('h-full w-full origin-left rounded-full', className)}
      style={{ '--bar-scale': value } as CSSProperties}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: value }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ ...motionSpring.bar, delay }}
    />
  )
}
