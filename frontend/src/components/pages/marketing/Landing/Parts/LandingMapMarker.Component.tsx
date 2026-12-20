'use client'

import { m } from 'motion/react'
import { motionSpring } from '@/styles/tokens'
import type { LandingMapMarkerProps } from './LandingMotion.Types'
import { markerVariants } from './LandingMotion.Utils'

export function LandingMapMarker({ transform, truckId, delay = 0, children }: LandingMapMarkerProps) {
  return (
    <g transform={transform} data-truck={truckId}>
      <m.g
        data-motion-marker=""
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        variants={markerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        transition={{ ...motionSpring.marker, delay }}>
        {children}
      </m.g>
    </g>
  )
}
