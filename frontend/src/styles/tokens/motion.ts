import type { Transition } from 'motion/react'

export type MotionEase = [number, number, number, number]

/** Mirrors the --ease-* custom properties in src/styles/globals.css. */
export const motionEase: Record<'enter' | 'exit' | 'toggle', MotionEase> = {
  enter: [0.22, 1, 0.36, 1],
  exit: [0.64, 0, 0.78, 0],
  toggle: [0.65, 0, 0.35, 1],
}

/** Mirrors the --dur-* custom properties in src/styles/globals.css, in seconds. */
export const motionDuration = {
  micro: 0.12,
  short: 0.22,
  long: 0.48,
  hero: 0.76,
} as const

export const motionSpring = {
  reveal: { type: 'spring', stiffness: 240, damping: 28, mass: 0.9 },
  bar: { type: 'spring', stiffness: 120, damping: 20 },
  marker: { type: 'spring', stiffness: 320, damping: 24 },
  nav: { type: 'spring', stiffness: 320, damping: 34 },
} satisfies Record<string, Transition>
