'use client'

import { useRef } from 'react'
import { m, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import type { LandingParallaxProps } from './LandingMotion.Types'

export function LandingParallax({ children, className }: LandingParallaxProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, 72])
  const smoothY = useSpring(y, { stiffness: 140, damping: 30, mass: 0.6 })

  return (
    <m.div ref={ref} data-motion-parallax="" className={className} style={reduceMotion ? undefined : { y: smoothY }}>
      {children}
    </m.div>
  )
}
