import type { IconName } from '@/components/atoms'

export interface PrivacySummaryItem {
  id: string
  value: string
  label: string
  icon: IconName
}

export interface PrivacySectionLink {
  label: string
  href: string
}

export interface PrivacySection {
  id: string
  title: string
  icon: IconName
  paragraphs: readonly string[]
  bullets?: readonly string[]
  links?: readonly PrivacySectionLink[]
}
