import type { EmergencySectionHeadingProps } from '../EmergencyDetail.Types'

export function EmergencySectionHeading({ icon, title, description, action, titleId }: EmergencySectionHeadingProps) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          {icon}
        </span>
        <div>
          <h2 id={titleId} className="m-0 text-base font-bold tracking-tight text-text-primary">
            {title}
          </h2>
          {description ? <p className="mt-0.5 mb-0 text-xs leading-relaxed text-slate-500">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
