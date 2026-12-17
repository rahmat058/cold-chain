import { cn } from '@/utils/ClassNames.Utils'
import type { BadgeProps, BadgeTone } from './Badge.Types'

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  danger: 'bg-rose-50 text-rose-600',
  info: 'bg-blue-50 text-blue-600',
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-2xs leading-tight font-semibold whitespace-nowrap',
        toneClasses[tone],
      )}>
      {label}
    </span>
  )
}
