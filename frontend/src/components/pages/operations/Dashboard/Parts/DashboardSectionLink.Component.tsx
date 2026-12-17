import type { DashboardSectionLinkProps } from '../Dashboard.Types'

export function DashboardSectionLink({ label, onClick, disabled }: DashboardSectionLinkProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="cursor-pointer rounded-md text-xs font-semibold text-brand-500 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50">
      {label}
    </button>
  )
}
