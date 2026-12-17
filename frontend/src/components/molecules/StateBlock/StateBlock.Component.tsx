import { Button } from '@/components/atoms'
import type { StateBlockProps } from './StateBlock.Types'

export function StateBlock({ kind, title, description, onRetry, retrying = false }: StateBlockProps) {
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
    <div className="rounded-2xl border border-slate-200/70 bg-white p-6 text-sm text-slate-500 shadow-card">
      <p className="m-0">{title}</p>
      {description ? <p className="mt-1 mb-0 text-xs text-slate-400">{description}</p> : null}
    </div>
  )
}
