import { Skeleton } from '@/components/atoms'

const kpiCards = ['shipments', 'trucks', 'pallets', 'alerts']
const shipmentRows = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5']
const temperatureLegend = ['frozen', 'chilled', 'ambient']

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span role="status" className="sr-only">
        Loading operations dashboard…
      </span>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key Performance Indicators">
        {kpiCards.map((card) => (
          <article
            key={card}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="flex w-full items-start gap-3.5">
              <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-7 w-16" />
              </div>
              <Skeleton className="mt-4 h-3 w-24 shrink-0" />
            </div>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12" aria-label="Operations overview">
        <div className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card lg:col-span-3">
          <Skeleton className="mb-4 h-5 w-48" />
          <div className="my-2 flex items-center justify-center">
            <Skeleton className="h-40 w-40 rounded-full" />
          </div>
          <div className="mt-5 space-y-2.5">
            {temperatureLegend.map((legend) => (
              <div key={legend} className="flex items-center justify-between gap-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        </div>

        <section className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3 w-14" />
          </div>
          <div className="space-y-3">
            <div className="flex gap-3 border-b border-slate-100 pb-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="ml-auto h-3 w-12" />
            </div>
            {shipmentRows.map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="ml-auto h-4 w-12" />
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-14" />
          </div>
          <div className="relative min-h-[210px] flex-1 overflow-hidden rounded-xl border border-slate-200/60 bg-map-canvas p-3.5">
            <Skeleton className="h-full min-h-[180px] w-full rounded-lg" />
            <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white/95 p-3.5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2.5 w-32" />
                </div>
              </div>
              <Skeleton className="h-7 w-20 rounded-lg" />
            </div>
          </div>
        </section>
      </section>
    </div>
  )
}
