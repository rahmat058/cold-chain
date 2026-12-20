import type { Metadata } from 'next'
import { Terms } from '@/components/pages'

export const metadata: Metadata = {
  title: 'Terms of service — ColdChain Pro',
  description: 'The prototype scope, allocation rules and limitations for using ColdChain Pro.',
}

export default function TermsPage() {
  return <Terms />
}
