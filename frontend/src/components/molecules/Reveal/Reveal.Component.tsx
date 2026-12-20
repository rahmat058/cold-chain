'use client'

import { m } from 'motion/react'
import type { RevealItemProps, RevealProps } from './Reveal.Types'
import { revealBlockVariants, revealContainerVariants, revealItemVariants } from './Reveal.Utils'

export function Reveal({
  children,
  as = 'div',
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  stagger = 0,
  delay = 0,
  amount = 0.2,
}: RevealProps) {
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

export function RevealItem({ children, as = 'div', className, 'aria-label': ariaLabel }: RevealItemProps) {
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
