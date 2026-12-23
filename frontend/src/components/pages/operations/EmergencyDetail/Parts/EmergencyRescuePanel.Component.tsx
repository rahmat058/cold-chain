import { Badge, Button, Icon, LinkButton } from '@/components/atoms'
import type { EmergencyStatus } from '@/services/emergencies'
import { cn } from '@/utils/ClassNames.Utils'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { rescuePlanStatusMeta } from '@/utils/Status.Utils'
import type { EmergencyRescuePanelProps } from '../EmergencyDetail.Types'

const GENERATABLE_STATUSES: readonly EmergencyStatus[] = ['DETECTED', 'PLANNING', 'PENDING_APPROVAL', 'REJECTED']

export function EmergencyRescuePanel({ emergency, isGenerating, onGenerate, className }: EmergencyRescuePanelProps) {
  const latestPlan = emergency.rescuePlans[0]
  const latestStatus = latestPlan ? rescuePlanStatusMeta[latestPlan.status] : null
  const canGenerate = GENERATABLE_STATUSES.includes(emergency.status)

  return (
    <section
      className={cn('rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card', className)}
      aria-label="Rescue planning">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Icon name="shield-plus" size={18} strokeWidth={1.9} />
        </span>
        <h2 className="m-0 text-base font-bold tracking-tight text-text-primary">Rescue planning</h2>
      </div>

      <p className="mt-3 mb-0 text-xs leading-relaxed text-slate-500">
        Generate a deterministic plan from current fleet capacity, temperature compatibility and route policy. Plans are
        advisory and never reserve capacity automatically.
      </p>

      {latestPlan && latestStatus ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Latest plan</p>
            <Badge label={latestStatus.label} tone={latestStatus.tone} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-text-primary">
              <Icon name="clipboard" size={13} strokeWidth={2} className="text-brand-500" />
              {formatShortId(latestPlan.rescuePlanId)}
            </span>
            <span className="text-slate-300">·</span>
            <span>Revision {latestPlan.revision}</span>
            <span className="text-slate-300">·</span>
            <span>{formatDateTime(latestPlan.createdAt)}</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Badge
              label={latestPlan.complete ? 'Complete' : 'Incomplete'}
              tone={latestPlan.complete ? 'success' : 'warning'}
            />
            <LinkButton
              href={`/rescue-plans/${latestPlan.rescuePlanId}`}
              variant="secondary"
              size="sm"
              className="ml-auto">
              Open latest plan
              <Icon name="arrow-right" size={14} strokeWidth={2} />
            </LinkButton>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5">
          <p className="m-0 flex items-start gap-2 text-xs leading-relaxed text-slate-600">
            <Icon name="info" size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-500" />
            No rescue plan has been generated for this emergency yet.
          </p>
        </div>
      )}

      <Button onClick={onGenerate} disabled={isGenerating || !canGenerate} className="mt-4 w-full">
        <Icon
          name={isGenerating ? 'loader' : 'shield-plus'}
          size={16}
          strokeWidth={2}
          className={isGenerating ? 'animate-spin' : undefined}
        />
        {isGenerating ? 'Generating…' : 'Generate Rescue Plan'}
      </Button>
      {canGenerate ? (
        <p className="mt-2.5 mb-0 text-center text-2xs leading-relaxed text-slate-400">
          Incomplete plans are marked and cannot be approved as complete.
        </p>
      ) : (
        <p className="mt-2.5 mb-0 text-center text-2xs leading-relaxed text-slate-500">
          Rescue plans cannot be generated after the emergency has been dispatched, completed, cancelled or failed.
        </p>
      )}
    </section>
  )
}
