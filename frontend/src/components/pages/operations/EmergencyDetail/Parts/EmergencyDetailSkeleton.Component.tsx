import { Skeleton } from '@/components/atoms'

const statCards = ['pallets', 'temp', 'severity', 'plans']
const cargoRows = ['row-1', 'row-2']
const planRows = ['plan-1', 'plan-2']

export function EmergencyDetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <span role="status" className="sr-only">
        Loading emergency…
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
        <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card xl:order-2 xl:col-span-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-9 rounded-xl" />
            <Skeleton className="h-5 w-32" />
          </div>
          <div className="mt-4 space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
          <Skeleton className="mt-4 h-24 w-full rounded-xl" />
          <Skeleton className="mt-4 h-10 w-full rounded-lg" />
          <Skeleton className="mt-3 h-3 w-2/3 self-center" />
        </div>

        <div className="space-y-5 xl:order-1 xl:col-span-8">
          <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-72" />
              </div>
            </div>
            <Skeleton className="h-20 w-full rounded-xl" />
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {statCards.map((card) => (
                <div key={card} className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-24" />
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
            <div className="space-y-3">
              {cargoRows.map((row) => (
                <div key={row} className="flex items-center gap-4 rounded-lg border border-slate-100 p-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="ml-auto h-4 w-24" />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-56" />
              </div>
            </div>
            <div className="space-y-3">
              {planRows.map((row) => (
                <div key={row} className="flex items-center gap-4 rounded-lg border border-slate-100 p-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="ml-auto h-7 w-7 rounded-lg" />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
