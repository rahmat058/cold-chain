'use client'

import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Input, Select, Textarea } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { emergencyFormSchema, emptyEmergencyForm, toEmergencyPayload } from '../Emergencies.Services'
import type { EmergencyFormProps, EmergencyFormValues } from '../Emergencies.Types'

const typeOptions = [
  { value: 'COOLING_FAILURE', label: 'Cooling failure' },
  { value: 'TEMPERATURE_BREACH', label: 'Temperature breach' },
]

const severityOptions = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

export function EmergencyForm({ trucks, pending, serverError, onCancel, onSubmit }: EmergencyFormProps) {
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<EmergencyFormValues>({
    resolver: zodResolver(emergencyFormSchema),
    defaultValues: {
      ...emptyEmergencyForm(),
      truckId: trucks[0]?.id ?? '',
    },
    mode: 'onSubmit',
  })

  useEffect(() => {
    if (getValues('truckId') === '' && trucks[0]) {
      setValue('truckId', trucks[0].id, { shouldValidate: true })
    }
  }, [trucks, getValues, setValue])

  const truckOptions = trucks.map((truck) => ({
    value: truck.id,
    label: `${truck.truckNumber} · ${truck.status}`,
  }))

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(toEmergencyPayload(values)))} className="space-y-5" noValidate>
      {serverError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {serverError}
        </p>
      ) : null}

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
          hint="Optional">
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
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
        <Button type="submit" disabled={pending || trucks.length === 0}>
          {pending ? 'Reporting…' : 'Create Emergency'}
        </Button>
        <Button type="button" variant="destructive" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
