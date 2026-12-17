import { Icon } from '@/components/atoms'
import type { DashboardSectionLinkProps } from '../Dashboard.Types'

export function DashboardSectionLink({ label, onClick, disabled }: DashboardSectionLinkProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex cursor-pointer items-center gap-1 rounded-md text-md font-semibold text-brand-600 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50">
      {label}
      <Icon name="arrow-right" size={16} />
    </button>
  )
}
