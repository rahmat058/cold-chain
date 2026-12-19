'use client'

import { useState } from 'react'
import { Badge, Icon } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { RejectedCandidatesProps } from '../RescuePlanDetail.Types'

export function RejectedCandidates({ candidates, defaultOpen = false }: RejectedCandidatesProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="rejected-candidates-title">
      <details
        open={isOpen}
        onToggle={(event) => setIsOpen(event.currentTarget.open)}
        className="group"
        aria-labelledby="rejected-candidates-title">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Icon name="octagon-x" size={18} strokeWidth={1.9} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="rejected-candidates-title" className="m-0 text-base font-bold tracking-tight text-text-primary">
                  Rejected candidates
                </h2>
                <Badge label={`${candidates.length} blocked`} tone={candidates.length > 0 ? 'danger' : 'neutral'} />
              </div>
              <p className="mt-0.5 mb-0 text-xs text-slate-500">
                Trucks filtered out before scoring, with the exact blocker for each.
              </p>
            </div>
          </div>
          <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors group-hover:bg-slate-50">
            <Icon
              name="chevron-down"
              size={15}
              strokeWidth={2}
              className={cn('transition-transform', isOpen && 'rotate-180')}
            />
          </span>
        </summary>

        <div className="mt-4">
          {candidates.length === 0 ? (
            <p className="m-0 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
              No trucks were rejected by the planner.
            </p>
          ) : (
            <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 lg:grid-cols-2">
              {candidates.map((candidate) => (
                <li key={candidate.truckId} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                        <Icon name="truck" size={14} strokeWidth={2} />
                      </span>
                      <h3 className="m-0 text-sm font-semibold text-text-primary">{candidate.truckNumber}</h3>
                    </div>
                    <Badge label="Blocked" tone="danger" />
                  </div>
                  <ul className="mt-2 mb-0 list-none space-y-1 p-0 text-2xs text-slate-600">
                    {candidate.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-1.5">
                        <Icon name="x" size={12} strokeWidth={2.2} className="mt-0.5 shrink-0 text-rose-500" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>
    </section>
  )
}
