import { Badge, Icon, type BadgeTone } from '@/components/atoms'
import type { TriageRecommendation } from '@/services/rescue'
import { cn } from '@/utils/ClassNames.Utils'
import type { RescueTriageAssistantProps } from '../RescuePlanDetail.Types'

const recommendationMeta: Record<TriageRecommendation, { label: string; tone: BadgeTone }> = {
  READY_FOR_REVIEW: { label: 'Ready for review', tone: 'success' },
  INCOMPLETE_RESCUE: { label: 'Incomplete rescue', tone: 'warning' },
  NO_AFFECTED_CARGO: { label: 'No affected cargo', tone: 'neutral' },
}

export function RescueTriageAssistant({ assistant }: RescueTriageAssistantProps) {
  const recommendation = recommendationMeta[assistant.recommendation]
  const isWarning = assistant.recommendation === 'INCOMPLETE_RESCUE'

  return (
    <section
      className={cn(
        'rounded-2xl border p-5 shadow-card',
        isWarning
          ? 'border-amber-200/80 bg-gradient-to-br from-amber-50/80 to-white'
          : 'border-brand-100 bg-gradient-to-br from-brand-50/70 to-white',
      )}
      aria-label="AI-assisted triage">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              'flex size-9 items-center justify-center rounded-xl',
              isWarning ? 'bg-amber-100 text-amber-700' : 'bg-brand-500 text-white shadow-tile-brand',
            )}>
            <Icon name="zap" size={18} strokeWidth={2} />
          </span>
          <div>
            <h2 className="m-0 text-base font-bold tracking-tight text-text-primary">AI-assisted triage</h2>
            <p className="mt-0.5 mb-0 text-2xs font-medium text-slate-500">
              {assistant.provider} · {assistant.version}
            </p>
          </div>
        </div>
        <Badge label={recommendation.label} tone={recommendation.tone} />
      </div>

      <p className="mt-4 mb-0 text-sm leading-relaxed text-slate-700">{assistant.summary}</p>

      {assistant.riskFlags.length > 0 ? (
        <div className="mt-4">
          <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Risk flags</p>
          <ul className="mt-2 mb-0 list-none space-y-1.5 p-0">
            {assistant.riskFlags.map((flag) => (
              <li key={flag} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                <Icon name="alert-triangle" size={14} strokeWidth={2} className="mt-0.5 shrink-0 text-amber-500" />
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {assistant.candidateNotes.length > 0 ? (
        <div className="mt-4">
          <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Candidate notes</p>
          <ul className="mt-2 mb-0 list-none space-y-1.5 p-0">
            {assistant.candidateNotes.map((note) => (
              <li key={note.truckId} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                <span className="mt-0.5 shrink-0 font-mono font-semibold text-brand-700">{note.truckNumber}</span>
                <span>{note.note}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 mb-0 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5 text-2xs leading-relaxed text-slate-600">
        <Icon name="shield" size={14} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-600" />
        <span>
          Deterministic eligibility, temperature and capacity checks run before assistance and cannot be overridden by
          it.
        </span>
      </p>
    </section>
  )
}
