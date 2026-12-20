'use client'

import Link from 'next/link'
import { buttonClassName } from '@/components/atoms/Button'
import { Icon } from '@/components/atoms/Icon'
import { cn } from '@/utils/ClassNames.Utils'
import type {
  PaginationContentProps,
  PaginationEllipsisProps,
  PaginationItemProps,
  PaginationLinkProps,
  PaginationNextProps,
  PaginationPreviousProps,
  PaginationProps,
} from './Pagination.Types'

export function Pagination({ className, ...props }: PaginationProps) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn('mx-auto flex w-full justify-center', className)}
      {...props}
    />
  )
}

export function PaginationContent({ className, ...props }: PaginationContentProps) {
  return <ul data-slot="pagination-content" className={cn('flex items-center gap-1', className)} {...props} />
}

export function PaginationItem(props: PaginationItemProps) {
  return <li data-slot="pagination-item" {...props} />
}

export function PaginationLink({
  className,
  isActive,
  disabled = false,
  size = 'icon-sm',
  onClick,
  ...props
}: PaginationLinkProps) {
  return (
    <Link
      aria-current={isActive ? 'page' : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      className={buttonClassName(
        isActive ? 'secondary' : 'ghost',
        size,
        cn('px-2.5', disabled && 'pointer-events-none opacity-50', className),
      )}
      onClick={(event) => {
        if (disabled) {
          event.preventDefault()
          return
        }
        onClick?.(event)
      }}
      {...props}
    />
  )
}

export function PaginationPrevious({ className, text = 'Previous', ...props }: PaginationPreviousProps) {
  return (
    <PaginationLink aria-label="Go to previous page" size="sm" className={cn('gap-1 px-2.5', className)} {...props}>
      <Icon name="chevron-left" size={14} strokeWidth={2} />
      <span className="hidden sm:block">{text}</span>
    </PaginationLink>
  )
}

export function PaginationNext({ className, text = 'Next', ...props }: PaginationNextProps) {
  return (
    <PaginationLink aria-label="Go to next page" size="sm" className={cn('gap-1 px-2.5', className)} {...props}>
      <span className="hidden sm:block">{text}</span>
      <Icon name="chevron-right" size={14} strokeWidth={2} />
    </PaginationLink>
  )
}

export function PaginationEllipsis({ className, ...props }: PaginationEllipsisProps) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn('flex size-7 items-center justify-center text-text-muted', className)}
      {...props}>
      <Icon name="ellipsis" size={14} strokeWidth={2} />
    </span>
  )
}
