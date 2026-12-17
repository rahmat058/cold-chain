'use client'

import { useState, type FormEvent } from 'react'
import { Button, Icon, Input, Select } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { parseTruckForm } from '../Trucks.Services'
import type { TruckFormProps, TruckFormValues } from '../Trucks.Types'

const statusOptions = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'IN_TRANSIT', label: 'In transit' },
  { value: 'OUT_OF_SERVICE', label: 'Out of service' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
] as const

export function TruckForm({
  mode,
  truckNumber,
  initialValues,
  pending,
  serverError,
  onCancel,
  onSubmit,
}: TruckFormProps) {
  const [values, setValues] = useState<TruckFormValues>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const updateField = <K extends keyof TruckFormValues>(key: K, value: TruckFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const updateZone = (index: number, key: 'minTemp' | 'maxTemp', value: string) => {
    setValues((current) => ({
      ...current,
      temperatureZones: current.temperatureZones.map((zone, zoneIndex) =>
        zoneIndex === index ? { ...zone, [key]: value } : zone,
      ),
    }))
  }

  const addZone = () => {
    setValues((current) => ({
      ...current,
      temperatureZones: [...current.temperatureZones, { minTemp: '', maxTemp: '' }],
    }))
  }

  const removeZone = (index: number) => {
    setValues((current) => ({
      ...current,
      temperatureZones: current.temperatureZones.filter((_, zoneIndex) => zoneIndex !== index),
    }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = parseTruckForm(values)
    if (!parsed.success) {
      setErrors(parsed.errors)
      return
    }
    setErrors({})
    onSubmit(values)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      noValidate>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-text-primary">
          {mode === 'create' ? 'Add Truck' : `Edit ${truckNumber ?? 'Truck'}`}
        </h2>
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={pending}>
          Close
        </Button>
      </div>

      {serverError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {serverError}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="Truck number" htmlFor="truck-number" error={errors.truckNumber}>
          <Input
            id="truck-number"
            value={values.truckNumber}
            onChange={(event) => updateField('truckNumber', event.target.value)}
            placeholder="TRUCK-006"
            invalid={Boolean(errors.truckNumber)}
            required
          />
        </FormField>

        <FormField label="Total capacity (pallets)" htmlFor="truck-capacity" error={errors.totalCapacity}>
          <Input
            id="truck-capacity"
            type="number"
            min="1"
            step="1"
            value={values.totalCapacity}
            onChange={(event) => updateField('totalCapacity', event.target.value)}
            placeholder="12"
            invalid={Boolean(errors.totalCapacity)}
            required
          />
        </FormField>

        <FormField label="Status" htmlFor="truck-status" error={errors.status}>
          <Select
            id="truck-status"
            value={values.status}
            onChange={(event) => updateField('status', event.target.value as TruckFormValues['status'])}>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Origin" htmlFor="truck-origin" error={errors.origin}>
          <Input
            id="truck-origin"
            value={values.origin}
            onChange={(event) => updateField('origin', event.target.value)}
            placeholder="Dhaka"
            invalid={Boolean(errors.origin)}
          />
        </FormField>

        <FormField label="Destination" htmlFor="truck-destination" error={errors.destination}>
          <Input
            id="truck-destination"
            value={values.destination}
            onChange={(event) => updateField('destination', event.target.value)}
            placeholder="Chattogram"
            invalid={Boolean(errors.destination)}
          />
        </FormField>

        <FormField label="Latitude" htmlFor="truck-latitude" error={errors.latitude} hint="Optional, -90 to 90">
          <Input
            id="truck-latitude"
            type="number"
            step="0.000001"
            value={values.latitude}
            onChange={(event) => updateField('latitude', event.target.value)}
            placeholder="23.8103"
            invalid={Boolean(errors.latitude)}
          />
        </FormField>

        <FormField label="Longitude" htmlFor="truck-longitude" error={errors.longitude} hint="Optional, -180 to 180">
          <Input
            id="truck-longitude"
            type="number"
            step="0.000001"
            value={values.longitude}
            onChange={(event) => updateField('longitude', event.target.value)}
            placeholder="90.4125"
            invalid={Boolean(errors.longitude)}
          />
        </FormField>
      </div>

      <fieldset className="space-y-3 border-0 p-0">
        <div className="flex items-center justify-between gap-3">
          <legend className="text-xs font-medium text-slate-600">Temperature zones (°C)</legend>
          <Button type="button" variant="secondary" size="sm" onClick={addZone} disabled={pending}>
            <Icon name="plus" size={14} strokeWidth={2} />
            Add zone
          </Button>
        </div>
        {errors.temperatureZones ? (
          <p className="text-2xs font-medium text-rose-600" role="alert">
            {errors.temperatureZones}
          </p>
        ) : null}
        <div className="space-y-3">
          {values.temperatureZones.map((zone, index) => (
            <div key={index} className="flex flex-wrap items-end gap-3">
              <FormField label="Min °C" htmlFor={`truck-zone-min-${index}`} className="w-28">
                <Input
                  id={`truck-zone-min-${index}`}
                  type="number"
                  step="0.01"
                  value={zone.minTemp}
                  onChange={(event) => updateZone(index, 'minTemp', event.target.value)}
                  invalid={Boolean(errors.temperatureZones)}
                />
              </FormField>
              <FormField label="Max °C" htmlFor={`truck-zone-max-${index}`} className="w-28">
                <Input
                  id={`truck-zone-max-${index}`}
                  type="number"
                  step="0.01"
                  value={zone.maxTemp}
                  onChange={(event) => updateZone(index, 'maxTemp', event.target.value)}
                  invalid={Boolean(errors.temperatureZones)}
                />
              </FormField>
              {values.temperatureZones.length > 1 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => removeZone(index)} disabled={pending}>
                  Remove
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : mode === 'create' ? 'Create Truck' : 'Save Changes'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
