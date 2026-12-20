'use client'

import { m } from 'motion/react'
import type { LandingRevealProps } from './LandingMotion.Types'
import { revealBlockVariants, revealContainerVariants } from './LandingMotion.Utils'

export function LandingReveal({
  children,
  as = 'div',
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  stagger = 0,
  delay = 0,
  amount = 0.2,
}: LandingRevealProps) {
  const revealProps = {
    className,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'data-motion-reveal': '',
    initial: 'hidden',
    whileInView: 'visible',
    viewport: { once: true, amount },
    variants: stagger > 0 ? revealContainerVariants(stagger, delay) : revealBlockVariants,
  }

  if (as === 'section') {
    return <m.section {...revealProps}>{children}</m.section>
  }

  if (as === 'ul') {
    return <m.ul {...revealProps}>{children}</m.ul>
  }

  if (as === 'figure') {
    return <m.figure {...revealProps}>{children}</m.figure>
  }

  return <m.div {...revealProps}>{children}</m.div>
}
