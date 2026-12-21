import { Suspense } from 'react'
import { Trucks } from '@/components/pages'

export default function TrucksPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading trucks…</div>}>
      <Trucks />
    </Suspense>
  )
}
