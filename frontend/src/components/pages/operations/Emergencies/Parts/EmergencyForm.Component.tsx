'use client'

import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Icon, Input, Select, Textarea } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { generateIdempotencyKey } from '@/utils/Idempotency.Utils'
import {
  emergencyEditFormSchema,
  emergencyFormSchema,
  toEmergencyPayload,
  toEmergencyUpdatePayload,
} from '../Emergencies.Services'
import type { EmergencyFormProps, EmergencyFormValues } from '../Emergencies.Types'

const typeOptions = [
  { value: 'COOLING_FAILURE', label: 'Cooling failure' },
  { value: 'TEMPERATURE_BREACH', label: 'Temperature breach' },
  { value: 'BREAKDOWN', label: 'Breakdown' },
  { value: 'DELAY', label: 'Delay' },
]

const severityOptions = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

export function EmergencyForm({
  mode,
  trucks,
  truckNumber,
  initialValues,
  pending,
  serverError,
  onCancel,
  onSubmit,
}: EmergencyFormProps) {
  const isEdit = mode === 'edit'
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<EmergencyFormValues>({
    resolver: zodResolver(isEdit ? emergencyEditFormSchema : emergencyFormSchema),
    defaultValues: initialValues,
    mode: 'onSubmit',
  })

  useEffect(() => {
    if (mode === 'create' && getValues('truckId') === '' && trucks[0]) {
      setValue('truckId', trucks[0].id, { shouldValidate: true })
    }
  }, [mode, trucks, getValues, setValue])

  const truckOptions = trucks.map((truck) => ({
    value: truck.id,
    label: `${truck.truckNumber} · ${truck.status}`,
  }))
  const typeLabel = typeOptions.find((option) => option.value === initialValues.type)?.label ?? initialValues.type

  return (
    <form
      onSubmit={handleSubmit((values) =>
        onSubmit(isEdit ? toEmergencyUpdatePayload(values) : toEmergencyPayload(values), values.idempotencyKey),
      )}
      className="space-y-5"
      noValidate>
      {serverError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {serverError}
        </p>
      ) : null}

      {isEdit ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <input type="hidden" {...register('truckId')} />
          <input type="hidden" {...register('type')} />
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
            <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Truck</p>
            <p className="mt-1 mb-0 flex items-center gap-1.5 text-sm font-semibold text-text-primary">
              <Icon name="truck" size={15} strokeWidth={2} className="text-brand-500" />
              {truckNumber ?? '—'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
            <p className="m-0 text-2xs font-semibold tracking-wide text-slate-400 uppercase">Emergency type</p>
            <p className="mt-1 mb-0 flex items-center gap-1.5 text-sm font-semibold text-text-primary">
              <Icon name="alert-triangle" size={15} strokeWidth={2} className="text-amber-500" />
              {typeLabel}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            label="Truck"
            htmlFor="emergency-truck"
            error={errors.truckId?.message}
            hint="Cooling failure sets the truck out of service.">
            <Controller
              control={control}
              name="truckId"
              render={({ field }) => (
                <Select
                  id="emergency-truck"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={truckOptions}
                  placeholder={trucks.length === 0 ? 'No trucks available' : 'Select a truck'}
                  invalid={Boolean(errors.truckId)}
                  disabled={trucks.length === 0 || pending}
                />
              )}
            />
          </FormField>

          <FormField label="Emergency type" htmlFor="emergency-type" error={errors.type?.message}>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  id="emergency-type"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={typeOptions}
                  invalid={Boolean(errors.type)}
                  disabled={pending}
                />
              )}
            />
          </FormField>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="Severity" htmlFor="emergency-severity" error={errors.severity?.message}>
          <Controller
            control={control}
            name="severity"
            render={({ field }) => (
              <Select
                id="emergency-severity"
                value={field.value}
                onValueChange={field.onChange}
                options={severityOptions}
                invalid={Boolean(errors.severity)}
                disabled={pending}
              />
            )}
          />
        </FormField>

        <FormField
          label="Observed temperature (°C)"
          htmlFor="emergency-temp"
          error={errors.observedTemp?.message}
          hint="Optional — clear the field to remove the reading.">
          <Input
            id="emergency-temp"
            type="number"
            step="0.1"
            placeholder="-8.5"
            invalid={Boolean(errors.observedTemp)}
            disabled={pending}
            {...register('observedTemp')}
          />
        </FormField>

        <FormField
          label="Description"
          htmlFor="emergency-description"
          error={errors.description?.message}
          className="md:col-span-2">
          <Textarea
            id="emergency-description"
            placeholder="Describe the failure and current conditions."
            invalid={Boolean(errors.description)}
            disabled={pending}
            {...register('description')}
          />
        </FormField>

        {!isEdit ? (
          <FormField
            label="Idempotency key"
            htmlFor="emergency-idempotency-key"
            error={errors.idempotencyKey?.message}
            hint="Reuse the same key to safely retry an identical alert report."
            className="md:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <Controller
                control={control}
                name="idempotencyKey"
                render={({ field }) => (
                  <Input
                    id="emergency-idempotency-key"
                    value={field.value}
                    onChange={field.onChange}
                    className="min-w-0 flex-1 font-mono text-xs"
                  />
                )}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setValue('idempotencyKey', generateIdempotencyKey(), { shouldValidate: true })}
                disabled={pending}>
                <Icon name="rotate-ccw" size={14} strokeWidth={2} />
                New key
              </Button>
            </div>
          </FormField>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
        <Button type="submit" disabled={pending || (mode === 'create' && trucks.length === 0)}>
          {pending ? (isEdit ? 'Saving…' : 'Reporting…') : isEdit ? 'Save Changes' : 'Create Emergency'}
        </Button>
        <Button type="button" variant="destructive" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
