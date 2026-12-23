'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Badge, Button, Icon, Input } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { formatShortId } from '@/utils/Format.Utils'
import { emptyRetryStormForm, retryStormFormSchema, toRetryStormInput } from '../Simulations.Services'
import type { RetryStormCardProps, RetryStormFormValues } from '../Simulations.Types'

export function RetryStormCard({ result, apiError, isRunning, onRun }: RetryStormCardProps) {
  const [defaultValues] = useState<RetryStormFormValues>(() => emptyRetryStormForm())
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RetryStormFormValues>({
    resolver: zodResolver(retryStormFormSchema),
    defaultValues,
    mode: 'onSubmit',
  })

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="retry-storm-title">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-accent-purple">
          <Icon name="rotate-ccw" size={20} strokeWidth={2} />
        </span>
        <div>
          <h2 id="retry-storm-title" className="m-0 text-lg font-bold tracking-tight text-text-primary">
            Retry Storm
          </h2>
          <p className="mt-0.5 mb-0 text-xs leading-relaxed text-slate-500">
            Fires concurrent identical-key retries to prove a single booking is created and every other attempt replays
            the same result.
          </p>
        </div>
      </div>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit((values) => onRun(toRetryStormInput(values)))} noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Retry storm attempts" htmlFor="retry-attempts" error={errors.attempts?.message}>
            <Input
              id="retry-attempts"
              type="number"
              min="2"
              max="20"
              step="1"
              invalid={Boolean(errors.attempts)}
              disabled={isRunning}
              {...register('attempts')}
            />
          </FormField>

          <FormField
            label="Retry storm capacity (pallets)"
            htmlFor="retry-pallet-count"
            error={errors.palletCount?.message}>
            <Input
              id="retry-pallet-count"
              type="number"
              min="1"
              max="20"
              step="1"
              invalid={Boolean(errors.palletCount)}
              disabled={isRunning}
              {...register('palletCount')}
            />
          </FormField>
        </div>

        {apiError ? (
          <p
            className="m-0 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-relaxed font-medium text-rose-700"
            role="alert">
            <Icon name="octagon-x" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-rose-600" />
            <span>{apiError}</span>
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isRunning}>
            <Icon
              name={isRunning ? 'loader' : 'rotate-ccw'}
              size={16}
              strokeWidth={2}
              className={isRunning ? 'animate-spin motion-reduce:animate-none' : undefined}
            />
            {isRunning ? 'Running…' : 'Run Retry Storm'}
          </Button>
          {isRunning ? (
            <span role="status" className="text-xs font-medium text-slate-500">
              Running retry storm simulation…
            </span>
          ) : null}
        </div>
      </form>

      {result ? (
        <section className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-sm font-bold text-text-primary">Retry storm result</h3>
            <Badge
              label={result.idempotencyHeld ? 'Idempotency held' : 'Idempotency not held'}
              tone={result.idempotencyHeld ? 'success' : 'danger'}
            />
          </div>
          <p className="mt-1 mb-0 text-2xs text-slate-500">
            Simulation {formatShortId(result.simulationId)} · {result.durationMs} ms
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Attempts</dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">{result.attempts}</dd>
            </div>
            <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
              <dt className="text-2xs font-semibold tracking-wide text-emerald-700/75 uppercase">Created</dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">{result.created}</dd>
            </div>
            <div className="rounded-lg border border-sky-100 bg-sky-50/60 p-3">
              <dt className="text-2xs font-semibold tracking-wide text-sky-700/75 uppercase">Replayed</dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">{result.replayed}</dd>
            </div>
            <div className="rounded-lg border border-amber-100 bg-amber-50/60 p-3">
              <dt className="text-2xs font-semibold tracking-wide text-amber-700/75 uppercase">Conflicted</dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">{result.conflicted}</dd>
            </div>
            <div className="rounded-lg border border-rose-100 bg-rose-50/60 p-3">
              <dt className="text-2xs font-semibold tracking-wide text-rose-700/75 uppercase">Failed</dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">{result.failed}</dd>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Distinct bookings</dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">
                {result.distinctBookingIds}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">
                Allocated capacity (pallets)
              </dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">
                {result.allocatedPallets}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <dt className="text-2xs font-semibold tracking-wide text-slate-400 uppercase">Duration</dt>
              <dd className="mt-1 mb-0 text-base font-bold text-text-primary tabular-nums">{result.durationMs} ms</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </section>
  )
}
