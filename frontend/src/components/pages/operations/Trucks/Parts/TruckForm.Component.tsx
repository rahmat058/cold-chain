'use client'

import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Icon, Input, Select } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { findDistrictLocation } from '@/utils/Location.Utils'
import { truckFormSchema, toTruckPayload } from '../Trucks.Services'
import type { TruckFormProps, TruckFormValues } from '../Trucks.Types'
import { LocationPicker } from './LocationPicker.Component'

const statusOptions = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'IN_TRANSIT', label: 'In transit' },
  { value: 'OUT_OF_SERVICE', label: 'Out of service' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
]

interface ZoneFieldErrors {
  minTemp?: { message?: string }
  maxTemp?: { message?: string }
}

export function TruckForm({ mode, initialValues, pending, serverError, onCancel, onSubmit }: TruckFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TruckFormValues>({
    resolver: zodResolver(truckFormSchema),
    defaultValues: initialValues,
    mode: 'onSubmit',
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'temperatureZones',
  })

  const zoneErrors = Array.isArray(errors.temperatureZones)
    ? (errors.temperatureZones as unknown as ZoneFieldErrors[])
    : []

  const applyLocationCoordinates = (locationName: string) => {
    const district = findDistrictLocation(locationName)
    if (!district) return
    setValue('latitude', String(district.latitude), { shouldDirty: true, shouldValidate: true })
    setValue('longitude', String(district.longitude), { shouldDirty: true, shouldValidate: true })
  }

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(toTruckPayload(values)))} className="space-y-5" noValidate>
      {serverError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {serverError}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="Truck number" htmlFor="truck-number" error={errors.truckNumber?.message}>
          <Input
            id="truck-number"
            placeholder="TRUCK-006"
            invalid={Boolean(errors.truckNumber)}
            disabled={pending}
            {...register('truckNumber')}
          />
        </FormField>

        <FormField label="Total capacity (pallets)" htmlFor="truck-capacity" error={errors.totalCapacity?.message}>
          <Input
            id="truck-capacity"
            type="number"
            min="1"
            step="1"
            placeholder="12"
            invalid={Boolean(errors.totalCapacity)}
            disabled={pending}
            {...register('totalCapacity')}
          />
        </FormField>

        <FormField label="Status" htmlFor="truck-status" error={errors.status?.message}>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                id="truck-status"
                value={field.value}
                onValueChange={field.onChange}
                options={statusOptions}
                invalid={Boolean(errors.status)}
                disabled={pending}
              />
            )}
          />
        </FormField>

        <FormField label="Origin" htmlFor="truck-origin" error={errors.origin?.message}>
          <Controller
            control={control}
            name="origin"
            render={({ field }) => (
              <LocationPicker
                id="truck-origin"
                value={field.value}
                placeholder="Select origin district"
                invalid={Boolean(errors.origin)}
                disabled={pending}
                onSelect={(value) => {
                  field.onChange(value)
                  applyLocationCoordinates(value)
                }}
              />
            )}
          />
        </FormField>

        <FormField label="Destination" htmlFor="truck-destination" error={errors.destination?.message}>
          <Controller
            control={control}
            name="destination"
            render={({ field }) => (
              <LocationPicker
                id="truck-destination"
                value={field.value}
                placeholder="Select destination district"
                invalid={Boolean(errors.destination)}
                disabled={pending}
                onSelect={(value) => {
                  field.onChange(value)
                  applyLocationCoordinates(value)
                }}
              />
            )}
          />
        </FormField>

        <FormField
          label="Latitude"
          htmlFor="truck-latitude"
          error={errors.latitude?.message}
          hint="Optional, -90 to 90">
          <Input
            id="truck-latitude"
            type="number"
            step="0.000001"
            placeholder="23.8103"
            invalid={Boolean(errors.latitude)}
            disabled={pending}
            {...register('latitude')}
          />
        </FormField>

        <FormField
          label="Longitude"
          htmlFor="truck-longitude"
          error={errors.longitude?.message}
          hint="Optional, -180 to 180">
          <Input
            id="truck-longitude"
            type="number"
            step="0.000001"
            placeholder="90.4125"
            invalid={Boolean(errors.longitude)}
            disabled={pending}
            {...register('longitude')}
          />
        </FormField>
      </div>

      <fieldset className="space-y-3 border-0 p-0">
        <div className="flex items-center justify-between gap-3">
          <legend className="text-xs font-medium text-slate-600">Temperature zones (°C)</legend>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => append({ minTemp: '', maxTemp: '' })}
            disabled={pending}>
            <Icon name="plus" size={14} strokeWidth={2} />
            Add zone
          </Button>
        </div>
        <div className="space-y-3">
          {fields.map((field, index) => (
            <div key={field.id} className="flex flex-wrap items-end gap-3">
              <FormField
                label="Min °C"
                htmlFor={`truck-zone-min-${index}`}
                error={zoneErrors[index]?.minTemp?.message}
                className="w-28">
                <Input
                  id={`truck-zone-min-${index}`}
                  type="number"
                  step="0.01"
                  invalid={Boolean(zoneErrors[index]?.minTemp)}
                  disabled={pending}
                  {...register(`temperatureZones.${index}.minTemp`)}
                />
              </FormField>
              <FormField
                label="Max °C"
                htmlFor={`truck-zone-max-${index}`}
                error={zoneErrors[index]?.maxTemp?.message}
                className="w-28">
                <Input
                  id={`truck-zone-max-${index}`}
                  type="number"
                  step="0.01"
                  invalid={Boolean(zoneErrors[index]?.maxTemp)}
                  disabled={pending}
                  {...register(`temperatureZones.${index}.maxTemp`)}
                />
              </FormField>
              {fields.length > 1 ? (
                <Button
                  type="button"
                  variant="destructive-text"
                  size="sm"
                  onClick={() => remove(index)}
                  disabled={pending}>
                  Remove
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : mode === 'create' ? 'Create Truck' : 'Save Changes'}
        </Button>
        <Button type="button" variant="destructive" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
