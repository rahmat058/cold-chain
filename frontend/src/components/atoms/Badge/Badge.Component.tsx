import { cn } from '@/utils/ClassNames.Utils'
import type { BadgeProps, BadgeTone } from './Badge.Types'

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-text-secondary/10 text-text-secondary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
  info: 'bg-info/10 text-info',
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm leading-tight font-medium whitespace-nowrap',
        toneClasses[tone],
      )}>
      {label}
    </span>
  )
}
