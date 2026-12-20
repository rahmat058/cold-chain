import type { IconName } from '@/components/atoms'

export interface TermsSummaryItem {
  id: string
  value: string
  label: string
  icon: IconName
}

export interface TermsSectionLink {
  label: string
  href: string
}

export interface TermsSection {
  id: string
  title: string
  icon: IconName
  paragraphs: readonly string[]
  bullets?: readonly string[]
  links?: readonly TermsSectionLink[]
}
