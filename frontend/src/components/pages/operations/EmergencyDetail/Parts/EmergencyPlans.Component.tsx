import { Badge, Button, Icon, LinkButton, Tooltip, TooltipContent, TooltipTrigger } from '@/components/atoms'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/molecules'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { rescuePlanStatusMeta } from '@/utils/Status.Utils'
import type { EmergencyPlansProps } from '../EmergencyDetail.Types'
import { EmergencySectionHeading } from './EmergencySectionHeading.Component'

export function EmergencyPlans({ plans, onDeletePlan }: EmergencyPlansProps) {
  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="rescue-plan-history-title">
      <EmergencySectionHeading
        icon={<Icon name="shield-plus" size={18} strokeWidth={1.9} />}
        title="Rescue plans"
        titleId="rescue-plan-history-title"
        description="Every plan generated for this emergency, newest first."
        action={<Badge label={`${plans.length} plan${plans.length === 1 ? '' : 's'}`} tone="info" />}
      />

      {plans.length === 0 ? (
        <Empty className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-9">
          <EmptyHeader>
            <EmptyMedia className="mb-1 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-accent-purple text-white shadow-soft">
              <Icon name="route" size={26} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>No rescue plans yet</EmptyTitle>
            <EmptyDescription>
              Use Generate Rescue Plan in the rescue planning panel to find eligible rescue trucks for this emergency.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="custom-scroll overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead className="bg-surface-subtle">
              <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                <th className="px-3.5 py-3">Plan</th>
                <th className="px-3.5 py-3">Status</th>
                <th className="px-3.5 py-3">Revision</th>
                <th className="px-3.5 py-3">Planner</th>
                <th className="px-3.5 py-3">Coverage</th>
                <th className="px-3.5 py-3">Created</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {plans.map((plan) => {
                const planStatus = rescuePlanStatusMeta[plan.status]
                return (
                  <tr key={plan.rescuePlanId} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-3.5 py-3 font-semibold text-text-primary">{formatShortId(plan.rescuePlanId)}</td>
                    <td className="px-3.5 py-3">
                      <Badge label={planStatus.label} tone={planStatus.tone} />
                    </td>
                    <td className="px-3.5 py-3 text-slate-600">{plan.revision}</td>
                    <td className="px-3.5 py-3 text-slate-600">{plan.plannerVersion}</td>
                    <td className="px-3.5 py-3">
                      <Badge
                        label={plan.complete ? 'Complete' : 'Incomplete'}
                        tone={plan.complete ? 'success' : 'warning'}
                      />
                    </td>
                    <td className="px-3.5 py-3 text-slate-600">{formatDateTime(plan.createdAt)}</td>
                    <td className="px-3.5 py-3 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <LinkButton
                                href={`/rescue-plans/${plan.rescuePlanId}`}
                                variant="secondary"
                                size="icon-sm"
                                aria-label={`View plan ${formatShortId(plan.rescuePlanId)}`}>
                                <Icon name="clipboard" size={15} strokeWidth={2} />
                              </LinkButton>
                            }
                          />
                          <TooltipContent>View plan</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="destructive-text"
                                size="icon-sm"
                                aria-label={`Delete plan ${formatShortId(plan.rescuePlanId)}`}
                                onClick={() => onDeletePlan(plan)}
                              />
                            }>
                            <Icon name="trash" size={15} strokeWidth={2} />
                          </TooltipTrigger>
                          <TooltipContent>Delete plan</TooltipContent>
                        </Tooltip>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
