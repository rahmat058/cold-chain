'use client'

import { Icon } from '@/components/atoms'
import { MainLayout } from '@/components/templates'
import { useSimulations } from '@/hooks/useSimulations'
import { FlashSurgeCard } from './Parts/FlashSurgeCard.Component'
import { RetryStormCard } from './Parts/RetryStormCard.Component'

export function Simulations() {
  const {
    flashSurgeResult,
    flashSurgeError,
    isRunningFlashSurge,
    runFlashSurge,
    retryStormResult,
    retryStormError,
    isRunningRetryStorm,
    runRetryStorm,
  } = useSimulations()

  return (
    <MainLayout active="simulations">
      <div className="space-y-6">
        <header className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-lg ring-1 ring-brand-100">
                <Icon name="zap" size={23} strokeWidth={2} />
              </span>
              <div>
                <p className="m-0 text-2xs font-semibold tracking-[0.16em] text-brand-600 uppercase">
                  Concurrency verification
                </p>
                <h1 className="mt-1 mb-0 text-2xl font-bold tracking-tight text-text-primary sm:text-[28px]">
                  Load Tests
                </h1>
                <p className="mt-2 mb-0 max-w-2xl text-sm leading-relaxed text-slate-500">
                  Run bounded simulations against isolated synthetic trucks. Every run executes real bookings and
                  idempotency records against PostgreSQL, then cleans up the synthetic truck and reports the verified
                  outcome.
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <FlashSurgeCard
            result={flashSurgeResult}
            apiError={flashSurgeError}
            isRunning={isRunningFlashSurge}
            onRun={runFlashSurge}
          />
          <RetryStormCard
            result={retryStormResult}
            apiError={retryStormError}
            isRunning={isRunningRetryStorm}
            onRun={runRetryStorm}
          />
        </div>
      </div>
    </MainLayout>
  )
}
