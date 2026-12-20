'use client'

import { m, useReducedMotion } from 'motion/react'
import { motionEase } from '@/styles/tokens'
import type { LandingRoutePathProps } from './LandingMotion.Types'

export function LandingRoutePath({ d, className, delay = 0, duration = 1.3, strokeWidth = 3 }: LandingRoutePathProps) {
  const reduceMotion = useReducedMotion()

  return (
    <m.path
      d={d}
      className={className}
      data-motion-route=""
      fill="none"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      pathLength={1}
      initial={reduceMotion ? false : { pathLength: 0 }}
      whileInView={{ pathLength: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration, ease: motionEase.enter, delay }}
    />
  )
}
