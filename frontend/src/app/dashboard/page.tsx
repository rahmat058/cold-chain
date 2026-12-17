'use client'

import { useState } from 'react'
import { Dashboard } from '@/components/pages'
import { MainLayout, type OperationsSection } from '@/components/templates'

const sectionTitles: Record<OperationsSection, string> = {
  overview: 'Operations Dashboard',
  trucks: 'Trucks',
  bookings: 'Bookings',
  emergencies: 'Emergencies',
  rescue: 'Rescue plans',
  audit: 'Audit log',
}

export default function OperationsConsolePage() {
  const [active, setActive] = useState<OperationsSection>('overview')

  return (
    <MainLayout active={active} onNavigate={setActive}>
      {active === 'overview' ? (
        <Dashboard onNavigate={setActive} />
      ) : (
        <section className="rounded-lg border border-border bg-surface p-6" aria-labelledby="placeholder-title">
          <h1 id="placeholder-title" className="mb-2 text-display leading-tight font-bold">
            {sectionTitles[active]}
          </h1>
          <p className="m-0 text-text-secondary">
            This screen is scaffolded from the PRD and will be wired in the frontend phase.
          </p>
        </section>
      )}
    </MainLayout>
  )
}
