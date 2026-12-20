'use client'

import type { ReactNode } from 'react'
import Lenis from 'lenis/react'
import { LazyMotion, MotionConfig, domAnimation, useReducedMotion } from 'motion/react'

export function LandingMotion({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion()

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Lenis
          root
          options={{
            lerp: reduceMotion ? 1 : 0.1,
            smoothWheel: !reduceMotion,
            anchors: { offset: -96 },
          }}>
          {children}
        </Lenis>
      </MotionConfig>
    </LazyMotion>
  )
}
