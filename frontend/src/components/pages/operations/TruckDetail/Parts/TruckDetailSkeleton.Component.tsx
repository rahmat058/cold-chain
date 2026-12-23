import { Skeleton } from '@/components/atoms'

const statCards = ['total', 'allocated', 'available', 'zones']
const zoneCards = ['zone-1', 'zone-2']
const coordinateFields = ['latitude', 'longitude']

export function TruckDetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <span role="status" className="sr-only">
        Loading truck…
      </span>

      <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Skeleton className="size-12 shrink-0 rounded-xl" />
            <div className="space-y-2.5">
              <Skeleton className="h-7 w-28 rounded-lg" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-7 w-64" />
              <Skeleton className="h-3 w-72" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
          {statCards.map((card) => (
            <div key={card} className="rounded-xl bg-slate-50/70 p-3.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-2 h-7 w-16" />
              <Skeleton className="mt-3 h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-72" />
              </div>
            </div>
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="mt-4 h-10 w-full rounded-lg" />
          </section>

          <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-64" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {['total', 'allocated', 'available'].map((stat) => (
                <div key={stat} className="rounded-xl bg-slate-50/70 p-3.5">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="mt-2 h-6 w-12" />
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {['slot-1', 'slot-2', 'slot-3', 'slot-4'].map((slot) => (
                <div key={slot} className="rounded-xl border border-slate-100 p-3.5">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="mt-2 h-5 w-20 rounded-full" />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-64" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {zoneCards.map((zone) => (
                <div key={zone} className="rounded-xl border border-slate-100 p-4">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="mt-3 h-6 w-28" />
                  <Skeleton className="mt-3 h-1.5 w-full rounded-full" />
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-5 xl:col-span-4">
          <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
            <Skeleton className="h-20 w-full rounded-xl" />
            <div className="mt-3 grid grid-cols-2 gap-3">
              {coordinateFields.map((field) => (
                <div key={field} className="rounded-xl border border-slate-100 p-3">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="mt-2 h-4 w-20" />
                </div>
              ))}
            </div>
            <Skeleton className="mt-3 h-56 w-full rounded-xl" />
          </section>

          <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="mt-3 h-10 w-full rounded-lg" />
            <Skeleton className="mt-3 h-10 w-full rounded-lg" />
            <Skeleton className="mt-3 h-9 w-36 rounded-lg" />
          </section>
        </div>
      </div>
    </div>
  )
}
