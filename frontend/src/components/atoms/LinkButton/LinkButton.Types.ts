import type { AnchorHTMLAttributes, ReactNode } from 'react'
import type { ButtonSize, ButtonVariant } from '@/components/atoms/Button'

export interface LinkButtonProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className'> {
  href: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
}
