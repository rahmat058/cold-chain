import type { ReactNode } from 'react'

export type RevealTag = 'div' | 'section' | 'ul' | 'figure'

export interface RevealProps {
  children: ReactNode
  as?: RevealTag
  className?: string
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  stagger?: number
  delay?: number
  amount?: number
}

export interface RevealItemProps {
  children: ReactNode
  as?: 'div' | 'li' | 'nav'
  className?: string
  'aria-label'?: string
}
