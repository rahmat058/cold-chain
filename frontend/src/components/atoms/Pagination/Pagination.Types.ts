import type { ComponentProps } from 'react'
import type { ButtonProps } from '@/components/atoms/Button'

export type PaginationProps = ComponentProps<'nav'>
export type PaginationContentProps = ComponentProps<'ul'>
export type PaginationItemProps = ComponentProps<'li'>
export type PaginationLinkProps = {
  isActive?: boolean
  disabled?: boolean
  size?: ButtonProps['size']
} & ComponentProps<'a'>
export type PaginationPreviousProps = PaginationLinkProps & { text?: string }
export type PaginationNextProps = PaginationLinkProps & { text?: string }
export type PaginationEllipsisProps = ComponentProps<'span'>
