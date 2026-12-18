import Link from 'next/link'
import { buttonClassName } from '@/components/atoms/Button'
import type { LinkButtonProps } from './LinkButton.Types'

export function LinkButton({
  href,
  variant = 'default',
  size = 'default',
  className,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link href={href} className={buttonClassName(variant, size, className)} {...props}>
      {children}
    </Link>
  )
}
