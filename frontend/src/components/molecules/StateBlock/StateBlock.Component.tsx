import { Button, Icon } from '@/components/atoms'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../Empty'
import type { StateBlockProps } from './StateBlock.Types'

export function StateBlock({ kind, title, description, icon = 'info', onRetry, retrying = false }: StateBlockProps) {
  if (kind === 'error') {
    return (
      <div
        className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 shadow-card"
        role="alert">
        <p className="m-0 font-medium">{title}</p>
        {description ? <p className="m-0 text-rose-600">{description}</p> : null}
        {onRetry ? (
          <Button variant="secondary" disabled={retrying} onClick={onRetry} className="self-start">
            {retrying ? 'Retrying…' : 'Retry'}
          </Button>
        ) : null}
      </div>
    )
  }

  if (kind === 'loading') {
    return (
      <div
        className="rounded-2xl border border-slate-200/70 bg-white p-6 text-sm text-slate-500 shadow-card"
        aria-busy="true"
        aria-live="polite">
        <p className="m-0">{title}</p>
      </div>
    )
  }

  return (
    <Empty className="min-h-[280px] rounded-2xl border border-solid border-slate-200/70 bg-white px-6 py-12 shadow-card">
      <EmptyHeader>
        <EmptyMedia className="mb-3 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-purple text-white shadow-tile-brand">
          <Icon name={icon} size={30} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle className="text-base">{title}</EmptyTitle>
        {description ? <EmptyDescription>{description}</EmptyDescription> : null}
      </EmptyHeader>
    </Empty>
  )
}
