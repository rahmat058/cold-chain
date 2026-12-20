import type { IconName } from '@/components/atoms'

export interface ContactChannel {
  id: string
  title: string
  description: string
  detail: string
  href: string
  icon: IconName
}

export interface ContactFaqItem {
  id: string
  question: string
  answer: string
}
