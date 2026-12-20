import type { Metadata } from 'next'
import { Contact } from '@/components/pages'

export const metadata: Metadata = {
  title: 'Contact — ColdChain Pro',
  description: 'Route operations, booking and emergency requests to the right ColdChain Pro console workspace.',
}

export default function ContactPage() {
  return <Contact />
}
