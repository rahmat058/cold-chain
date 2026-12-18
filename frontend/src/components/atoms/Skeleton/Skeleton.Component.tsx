import { cn } from '@/utils/ClassNames.Utils'
import type { SkeletonProps } from './Skeleton.Types'

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-surface-subtle motion-reduce:animate-none', className)}
      {...props}
    />
  )
}
