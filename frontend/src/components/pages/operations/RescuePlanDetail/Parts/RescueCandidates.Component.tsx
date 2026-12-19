import { Badge, Icon } from '@/components/atoms'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/molecules'
import { cn } from '@/utils/ClassNames.Utils'
import type { RescueCandidate } from '@/services/rescue'
import type { RescueCandidatesProps } from '../RescuePlanDetail.Types'
import { RescueSectionHeading } from './RescueSectionHeading.Component'

const SCORE_ITEMS: Array<{ key: keyof RescueCandidate['scoreBreakdown']; label: string; weight: number }> = [
  { key: 'distance', label: 'Distance', weight: 40 },
  { key: 'eta', label: 'ETA', weight: 30 },
  { key: 'capacityFit', label: 'Capacity fit', weight: 20 },
  { key: 'routeCompatibility', label: 'Route compatibility', weight: 10 },
]

function ScoreBreakdown({ candidate }: { candidate: RescueCandidate }) {
  return (
    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
      <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Score breakdown</p>
      <dl className="mt-2.5 grid grid-cols-1 gap-x-5 gap-y-2.5 sm:grid-cols-2">
        {SCORE_ITEMS.map((item) => {
          const value = candidate.scoreBreakdown[item.key]
          const width = Math.max(0, Math.min(100, value))
          return (
            <div key={item.key}>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-2xs text-slate-500">
                  {item.label} <span className="text-slate-400">· {item.weight}%</span>
                </dt>
                <dd className="m-0 text-2xs font-semibold text-slate-700 tabular-nums">{value}</dd>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80" aria-hidden="true">
                <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${width}%` }} />
              </div>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

export function RescueCandidates({ candidates }: RescueCandidatesProps) {
  const recommendedCandidateId = candidates.find((candidate) => candidate.proposedPallets > 0)?.truckId

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="eligible-candidates-title">
      <RescueSectionHeading
        icon={<Icon name="truck" size={18} strokeWidth={1.9} />}
        title="Eligible candidates"
        titleId="eligible-candidates-title"
        description="Scored deterministically after status, temperature, capacity and route filters: distance 40 · ETA 30 · capacity fit 20 · route compatibility 10."
        action={<Badge label={`${candidates.length} eligible`} tone={candidates.length > 0 ? 'success' : 'neutral'} />}
      />

      {candidates.length === 0 ? (
        <Empty className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10">
          <EmptyHeader>
            <EmptyMedia className="mb-1 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-accent-red text-white shadow-soft">
              <Icon name="truck" size={26} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>No eligible rescue trucks were found</EmptyTitle>
            <EmptyDescription>
              Every truck was filtered out before scoring. Review the rejected candidate reasons below, then adjust
              fleet availability or generate a new plan.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {candidates.map((candidate, index) => {
            const recommended = candidate.truckId === recommendedCandidateId
            return (
              <article
                key={candidate.truckId}
                className={cn(
                  'rounded-xl border p-4 transition-shadow',
                  recommended
                    ? 'border-brand-200 bg-brand-25/70 shadow-soft'
                    : 'border-slate-200 bg-white hover:shadow-card-hover',
                )}
                aria-label={`Candidate ${candidate.truckNumber}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums',
                        recommended ? 'bg-brand-600 text-white shadow-tile-brand' : 'bg-slate-100 text-slate-600',
                      )}>
                      #{index + 1}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="m-0 text-sm font-bold text-text-primary">{candidate.truckNumber}</h3>
                        <Badge
                          label={recommended ? 'Recommended' : 'Eligible'}
                          tone={recommended ? 'success' : 'info'}
                        />
                      </div>
                      <p className="mt-1 mb-0 text-xs text-slate-500">
                        {candidate.proposedPallets > 0 ? (
                          <>
                            Proposed allocation:{' '}
                            <strong className="font-semibold text-text-primary">
                              {candidate.proposedPallets} pallet{candidate.proposedPallets === 1 ? '' : 's'}
                            </strong>
                          </>
                        ) : (
                          'Eligible standby — no pallets assigned in this plan'
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Score</p>
                    <p className="mt-0.5 mb-0 text-xl leading-none font-bold text-text-primary tabular-nums">
                      {candidate.score}
                    </p>
                  </div>
                </div>

                <ScoreBreakdown candidate={candidate} />

                {candidate.reasons.length > 0 ? (
                  <ul className="mt-3 mb-0 list-none space-y-1.5 p-0 text-2xs text-slate-600">
                    {candidate.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-1.5">
                        <Icon name="check" size={13} strokeWidth={2.2} className="mt-0.5 shrink-0 text-emerald-600" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
