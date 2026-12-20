'use client'

import { m } from 'motion/react'
import type { LandingRevealItemProps } from './LandingMotion.Types'
import { revealItemVariants } from './LandingMotion.Utils'

export function LandingRevealItem({
  children,
  as = 'div',
  className,
  'aria-label': ariaLabel,
}: LandingRevealItemProps) {
  const itemProps = {
    className,
    'aria-label': ariaLabel,
    'data-motion-reveal-item': '',
    variants: revealItemVariants,
  }

  if (as === 'li') {
    return <m.li {...itemProps}>{children}</m.li>
  }

  if (as === 'nav') {
    return <m.nav {...itemProps}>{children}</m.nav>
  }

  return <m.div {...itemProps}>{children}</m.div>
}
