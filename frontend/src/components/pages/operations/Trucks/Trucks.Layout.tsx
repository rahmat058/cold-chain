'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Icon, Input, Label, Select, type BadgeTone } from '@/components/atoms'
import { StateBlock } from '@/components/molecules'
import { MainLayout, Modal } from '@/components/templates'
import {
  createTruck,
  listTrucks,
  updateTruck,
  type CreateTruckPayload,
  type Truck,
  type TruckStatus,
} from '@/services/trucks'
import { TruckForm } from './Parts/TruckForm.Component'
import { emptyTruckForm, formatTemperatureZones, truckToFormValues } from './Trucks.Services'

const PAGE_LIMIT = 10

const statusFilterOptions = [
  { value: '', label: 'All statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'IN_TRANSIT', label: 'In transit' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'OUT_OF_SERVICE', label: 'Out of service' },
]

const statusMeta: Record<TruckStatus, { label: string; tone: BadgeTone }> = {
  AVAILABLE: { label: 'Available', tone: 'success' },
  IN_TRANSIT: { label: 'In transit', tone: 'info' },
  MAINTENANCE: { label: 'Maintenance', tone: 'warning' },
  OUT_OF_SERVICE: { label: 'Out of service', tone: 'danger' },
}

export function Trucks() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TruckStatus | ''>('')
  const [page, setPage] = useState(1)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
  const [editingTruck, setEditingTruck] = useState<Truck | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const query = {
    search: search.trim() === '' ? undefined : search.trim(),
    status: statusFilter === '' ? undefined : statusFilter,
    page,
    limit: PAGE_LIMIT,
  }

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['trucks', query],
    queryFn: () => listTrucks(query),
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: (variables: { mode: 'create' | 'edit'; truckId?: string; payload: CreateTruckPayload }) =>
      variables.mode === 'create'
        ? createTruck(variables.payload)
        : updateTruck(variables.truckId as string, variables.payload),
    onSuccess: (saved, variables) => {
      setFormMode(null)
      setEditingTruck(null)
      setNotice(`${saved.truckNumber} ${variables.mode === 'create' ? 'created' : 'updated'}.`)
      void queryClient.invalidateQueries({ queryKey: ['trucks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const openCreate = () => {
    mutation.reset()
    setEditingTruck(null)
    setFormMode('create')
    setNotice(null)
  }

  const openEdit = (truck: Truck) => {
    mutation.reset()
    setEditingTruck(truck)
    setFormMode('edit')
    setNotice(null)
  }

  const closeForm = () => {
    setFormMode(null)
    setEditingTruck(null)
    mutation.reset()
  }

  const handleSubmit = (payload: CreateTruckPayload) => {
    if (formMode === 'edit' && editingTruck) {
      mutation.mutate({ mode: 'edit', truckId: editingTruck.id, payload })
    } else {
      mutation.mutate({ mode: 'create', payload })
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.meta.total / Math.max(1, data.meta.limit))) : 1

  return (
    <MainLayout active="trucks">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">Trucks</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Manage fleet status, routes, temperature zones and derived pallet capacity.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Icon name="plus" size={16} strokeWidth={2} />
            Add Truck
          </Button>
        </div>

        {notice ? (
          <p
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            role="status">
            {notice}
          </p>
        ) : null}

        {formMode ? (
          <Modal
            open
            title={formMode === 'create' ? 'Add Truck' : `Edit ${editingTruck?.truckNumber ?? 'Truck'}`}
            description="Manage fleet status, routes, temperature zones and derived pallet capacity."
            size="lg"
            closeDisabled={mutation.isPending}
            onClose={closeForm}>
            <TruckForm
              key={editingTruck?.id ?? 'create'}
              mode={formMode}
              truckNumber={editingTruck?.truckNumber}
              initialValues={editingTruck ? truckToFormValues(editingTruck) : emptyTruckForm()}
              pending={mutation.isPending}
              serverError={
                mutation.isError
                  ? mutation.error instanceof Error
                    ? mutation.error.message
                    : 'Unable to save truck.'
                  : null
              }
              onCancel={closeForm}
              onSubmit={handleSubmit}
            />
          </Modal>
        ) : null}

        <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card" aria-label="Fleet list">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
              <div className="w-full sm:max-w-xs">
                <Label
                  htmlFor="trucks-search"
                  className="mb-1.5 block text-xs leading-normal font-medium text-text-secondary">
                  Search
                </Label>
                <Input
                  id="trucks-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setPage(1)
                  }}
                  placeholder="Truck number, origin or destination"
                />
              </div>
              <div className="w-full sm:w-44">
                <Label
                  htmlFor="trucks-status-filter"
                  className="mb-1.5 block text-xs leading-normal font-medium text-text-secondary">
                  Status
                </Label>
                <Select
                  id="trucks-status-filter"
                  value={statusFilter}
                  onValueChange={(value) => {
                    setStatusFilter(value as TruckStatus | '')
                    setPage(1)
                  }}
                  options={statusFilterOptions}
                  className="bg-white"
                />
              </div>
            </div>
          </div>

          {isPending ? (
            <StateBlock kind="loading" title="Loading trucks…" />
          ) : isError ? (
            <StateBlock
              kind="error"
              title={error instanceof Error ? error.message : 'Unable to load trucks.'}
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : !data || data.data.length === 0 ? (
            <StateBlock
              kind="empty"
              title="No trucks found"
              description={
                search || statusFilter
                  ? 'Try different filters or add a new truck.'
                  : 'Add the first truck to start planning capacity.'
              }
            />
          ) : (
            <>
              <div className="custom-scroll -mx-5 overflow-x-auto px-5">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-2xs font-semibold tracking-wider text-slate-400 uppercase">
                      <th className="pr-3 pb-3">Truck</th>
                      <th className="pr-3 pb-3">Status</th>
                      <th className="pr-3 pb-3">Temp. Zones</th>
                      <th className="pr-3 pb-3">Route</th>
                      <th className="pr-3 pb-3">Capacity</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {data.data.map((truck) => {
                      const meta = statusMeta[truck.status]
                      const utilization =
                        truck.totalCapacity > 0 ? Math.round((truck.allocatedPallets / truck.totalCapacity) * 100) : 0
                      return (
                        <tr key={truck.id} className="transition-colors hover:bg-slate-50/80">
                          <td className="py-3.5 pr-3 font-semibold text-text-primary">{truck.truckNumber}</td>
                          <td className="py-3.5 pr-3">
                            <Badge label={meta.label} tone={meta.tone} />
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">
                            {formatTemperatureZones(truck.temperatureZones)}
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">
                            {truck.origin && truck.destination ? `${truck.origin} → ${truck.destination}` : '—'}
                          </td>
                          <td className="py-3.5 pr-3 text-slate-600">
                            <div className="font-semibold text-text-primary">
                              {truck.allocatedPallets}/{truck.totalCapacity}{' '}
                              <span className="font-normal text-slate-400">({utilization}%)</span>
                            </div>
                            <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                              <div className="h-full rounded-full bg-brand-500" style={{ width: `${utilization}%` }} />
                            </div>
                            <div className="mt-1 text-2xs text-slate-400">{truck.availablePallets} available</div>
                          </td>
                          <td className="py-3.5 text-right">
                            <Button variant="secondary" size="sm" onClick={() => openEdit(truck)}>
                              <Icon name="pencil" size={14} strokeWidth={2} />
                              Edit
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>
                  Page {data.meta.page} of {totalPages} · {data.meta.total} trucks
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}>
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </MainLayout>
  )
}
