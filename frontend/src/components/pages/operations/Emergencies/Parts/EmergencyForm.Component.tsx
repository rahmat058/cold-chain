'use client'

import { useState, type FormEvent } from 'react'
import { Button, Input, Select, Textarea } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { parseEmergencyForm } from '../Emergencies.Services'
import type { EmergencyFormProps, EmergencyFormValues } from '../Emergencies.Types'

export function EmergencyForm({ trucks, pending, serverError, onCancel, onSubmit }: EmergencyFormProps) {
  const [values, setValues] = useState<EmergencyFormValues>({
    truckId: trucks[0]?.id ?? '',
    type: 'COOLING_FAILURE',
    severity: 'HIGH',
    description: '',
    observedTemp: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const effectiveTruckId = values.truckId || trucks[0]?.id || ''

  const updateField = <K extends keyof EmergencyFormValues>(key: K, value: EmergencyFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = parseEmergencyForm({ ...values, truckId: effectiveTruckId })
    if (!parsed.success) {
      setErrors(parsed.errors)
      return
    }
    setErrors({})
    onSubmit({ ...values, truckId: effectiveTruckId })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      noValidate>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-text-primary">Report Emergency</h2>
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
        <FormField
          label="Truck"
          htmlFor="emergency-truck"
          error={errors.truckId}
          hint="Cooling failure sets the truck out of service.">
          <Select
            id="emergency-truck"
            value={effectiveTruckId}
            onChange={(event) => updateField('truckId', event.target.value)}
            invalid={Boolean(errors.truckId)}
            disabled={trucks.length === 0 || pending}>
            {trucks.length === 0 ? <option value="">No trucks available</option> : null}
            {trucks.map((truck) => (
              <option key={truck.id} value={truck.id}>
                {truck.truckNumber} · {truck.status}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Emergency type" htmlFor="emergency-type">
          <Select
            id="emergency-type"
            value={values.type}
            onChange={(event) => updateField('type', event.target.value as EmergencyFormValues['type'])}>
            <option value="COOLING_FAILURE">Cooling failure</option>
            <option value="TEMPERATURE_BREACH">Temperature breach</option>
          </Select>
        </FormField>

        <FormField label="Severity" htmlFor="emergency-severity">
          <Select
            id="emergency-severity"
            value={values.severity}
            onChange={(event) => updateField('severity', event.target.value as EmergencyFormValues['severity'])}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </Select>
        </FormField>

        <FormField
          label="Observed temperature (°C)"
          htmlFor="emergency-temp"
          error={errors.observedTemp}
          hint="Optional">
          <Input
            id="emergency-temp"
            type="number"
            step="0.1"
            value={values.observedTemp}
            onChange={(event) => updateField('observedTemp', event.target.value)}
            placeholder="-8.5"
            invalid={Boolean(errors.observedTemp)}
          />
        </FormField>

        <FormField
          label="Description"
          htmlFor="emergency-description"
          error={errors.description}
          className="md:col-span-2">
          <Textarea
            id="emergency-description"
            value={values.description}
            onChange={(event) => updateField('description', event.target.value)}
            placeholder="Describe the failure and current conditions."
            invalid={Boolean(errors.description)}
            required
          />
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || trucks.length === 0}>
          {pending ? 'Reporting…' : 'Create Emergency'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
