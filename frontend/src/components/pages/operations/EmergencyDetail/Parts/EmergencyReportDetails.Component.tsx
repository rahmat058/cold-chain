import { Icon } from '@/components/atoms'
import { emergencyTypeLabels } from '@/utils/Status.Utils'
import { formatDateTime } from '@/utils/Format.Utils'
import type { EmergencyReportDetailsProps } from '../EmergencyDetail.Types'
import { EmergencySectionHeading } from './EmergencySectionHeading.Component'

export function EmergencyReportDetails({ emergency }: EmergencyReportDetailsProps) {
  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="report-details-title">
      <EmergencySectionHeading
        icon={<Icon name="reports" size={18} strokeWidth={1.9} />}
        title="Report details"
        titleId="report-details-title"
        description="Original report captured for this truck and the latest record updates."
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-2xs font-semibold text-slate-600">
            <Icon name="truck" size={12} strokeWidth={2} />
            {emergency.truckNumber}
          </span>
        }
      />

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
        <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Description</p>
        <p className="mt-1.5 mb-0 text-sm leading-relaxed text-slate-700">{emergency.description}</p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Truck</dt>
          <dd className="mt-0.5 text-sm font-semibold text-text-primary">{emergency.truckNumber}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Emergency type</dt>
          <dd className="mt-0.5 text-sm font-semibold text-text-primary">{emergencyTypeLabels[emergency.type]}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Reported</dt>
          <dd className="mt-0.5 text-sm font-semibold text-text-primary">{formatDateTime(emergency.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Last updated</dt>
          <dd className="mt-0.5 text-sm font-semibold text-text-primary">{formatDateTime(emergency.updatedAt)}</dd>
        </div>
      </dl>
    </section>
  )
}
