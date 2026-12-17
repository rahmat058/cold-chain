import Link from 'next/link'
import type { DashboardSectionLinkProps } from '../Dashboard.Types'

export function DashboardSectionLink({ label, href }: DashboardSectionLinkProps) {
  return (
    <Link
      href={href}
      className="text-xs font-semibold text-brand-500 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
      {label}
    </Link>
  )
}
