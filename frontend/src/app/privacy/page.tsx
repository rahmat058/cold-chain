import type { Metadata } from 'next'
import { Privacy } from '@/components/pages'

export const metadata: Metadata = {
  title: 'Privacy policy — ColdChain Pro',
  description: 'How ColdChain Pro handles fleet, booking, emergency and audit data in this prototype.',
}

export default function PrivacyPage() {
  return <Privacy />
}
