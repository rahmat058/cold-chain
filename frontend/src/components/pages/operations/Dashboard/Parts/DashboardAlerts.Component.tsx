import { Badge, Icon, type BadgeTone } from '@/components/atoms'
import { cn } from '@/utils/ClassNames.Utils'
import type { Emergency, EmergencyStatus, EmergencyType, Severity } from '@/services/emergencies'
import { formatTime } from '../Dashboard.Services'
import type { DashboardAlertsProps } from '../Dashboard.Types'
import { DashboardSectionLink } from './DashboardSectionLink.Component'

const typeLabels: Record<EmergencyType, string> = {
  COOLING_FAILURE: 'Cooling unit failure',
  TEMPERATURE_BREACH: 'Temperature breach',
}

const statusLabels: Record<EmergencyStatus, string> = {
  DETECTED: 'Detected',
  PLANNING: 'Planning',
  PENDING_APPROVAL: 'Pending approval',
  APPROVED: 'Approved',
  DISPATCHED: 'Dispatched',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  FAILED: 'Failed',
}

const severityMeta: Record<Severity, { label: string; tone: BadgeTone; iconClass: string }> = {
  CRITICAL: { label: 'Critical', tone: 'danger', iconClass: 'bg-danger/10 text-danger' },
  HIGH: { label: 'High', tone: 'danger', iconClass: 'bg-danger/10 text-danger' },
  MEDIUM: { label: 'Medium', tone: 'warning', iconClass: 'bg-warning/10 text-warning' },
  LOW: { label: 'Low', tone: 'info', iconClass: 'bg-info/10 text-info' },
}

const rescueQueueStatuses: EmergencyStatus[] = ['DETECTED', 'PLANNING', 'PENDING_APPROVAL', 'APPROVED']

function queueStatusTone(status: EmergencyStatus): BadgeTone {
  if (status === 'PENDING_APPROVAL' || status === 'APPROVED') return 'info'
  return 'warning'
}

function EmergencyRow({ emergency }: { emergency: Emergency }) {
  const severity = severityMeta[emergency.severity]
  return (
    <li className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            'mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full',
            severity.iconClass,
          )}>
          <Icon name="alert-triangle" size={16} />
        </span>
        <div className="min-w-0">
          <p className="m-0 text-md font-semibold text-text-primary">
            {emergency.truckNumber} · {typeLabels[emergency.type]}
          </p>
          <p className="m-0 line-clamp-1 text-sm text-text-secondary">{emergency.description}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge label={severity.label} tone={severity.tone} />
            <span className="text-xs text-text-muted">{statusLabels[emergency.status]}</span>
          </div>
        </div>
      </div>
      <span className="shrink-0 text-xs text-text-muted">{formatTime(emergency.createdAt)}</span>
    </li>
  )
}

export function DashboardAlerts({ emergencies, onViewAll, onViewRescue }: DashboardAlertsProps) {
  const recentAlerts = [...emergencies]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4)

  const rescueQueue = [...emergencies]
    .filter((emergency) => rescueQueueStatuses.includes(emergency.status))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section
        className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
        aria-labelledby="recent-alerts-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recent-alerts-title" className="m-0 text-lg leading-tight font-semibold text-text-primary">
            Recent Alerts
          </h2>
          <DashboardSectionLink label="View all" onClick={onViewAll} disabled={!onViewAll} />
        </div>
        {recentAlerts.length === 0 ? (
          <p className="m-0 flex items-center gap-2 rounded-md border border-border bg-canvas p-4 text-md text-text-secondary">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
              <Icon name="check" size={16} />
            </span>
            No active alerts. All shipments are within safe range.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {recentAlerts.map((emergency) => (
              <EmergencyRow key={emergency.id} emergency={emergency} />
            ))}
          </ul>
        )}
      </section>

      <section
        className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
        aria-labelledby="rescue-queue-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="rescue-queue-title" className="m-0 text-lg leading-tight font-semibold text-text-primary">
            Pending Rescue Actions
          </h2>
          <DashboardSectionLink label="View all" onClick={onViewRescue} disabled={!onViewRescue} />
        </div>
        {rescueQueue.length === 0 ? (
          <p className="m-0 flex items-center gap-2 rounded-md border border-border bg-canvas p-4 text-md text-text-secondary">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
              <Icon name="check" size={16} />
            </span>
            No pending rescue actions.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {rescueQueue.map((emergency) => (
              <li key={emergency.id} className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                    <Icon name="route" size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-md font-semibold text-text-primary">
                      {typeLabels[emergency.type]} · {emergency.truckNumber}
                    </p>
                    <p className="m-0 line-clamp-1 text-sm text-text-secondary">
                      {emergency.affectedShipments.length} affected shipment
                      {emergency.affectedShipments.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <Badge label={statusLabels[emergency.status]} tone={queueStatusTone(emergency.status)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
