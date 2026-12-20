import type { Variants } from 'motion/react'
import { motionDuration, motionEase, motionSpring } from '@/styles/tokens'

export const revealBlockVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: motionDuration.hero, ease: motionEase.enter },
  },
}

export const revealItemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: motionSpring.reveal },
}

export function revealContainerVariants(stagger: number, delay = 0): Variants {
  return {
    hidden: {},
    visible: { transition: { staggerChildren: stagger, delayChildren: delay } },
  }
}

export const markerVariants: Variants = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: { opacity: 1, scale: 1 },
}
