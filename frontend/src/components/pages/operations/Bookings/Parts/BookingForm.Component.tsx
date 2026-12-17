'use client'

import { useState, type FormEvent } from 'react'
import { Button, Icon, Input, Select } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { generateIdempotencyKey, parseBookingForm } from '../Bookings.Services'
import type { BookingFormProps, BookingFormValues } from '../Bookings.Types'

export function BookingForm({ initialValues, pending, serverError, onCancel, onSubmit }: BookingFormProps) {
  const [values, setValues] = useState<BookingFormValues>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const updateField = <K extends keyof BookingFormValues>(key: K, value: BookingFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const regenerateKey = () => updateField('idempotencyKey', generateIdempotencyKey())

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = parseBookingForm(values)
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
        <h2 className="text-base font-bold text-text-primary">New Booking</h2>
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
        <FormField label="Shipment reference" htmlFor="booking-reference" error={errors.reference}>
          <Input
            id="booking-reference"
            value={values.reference}
            onChange={(event) => updateField('reference', event.target.value)}
            placeholder="SHIP-2026-1004"
            invalid={Boolean(errors.reference)}
            required
          />
        </FormField>

        <FormField label="Pallet count" htmlFor="booking-pallets" error={errors.palletCount}>
          <Input
            id="booking-pallets"
            type="number"
            min="1"
            step="1"
            value={values.palletCount}
            onChange={(event) => updateField('palletCount', event.target.value)}
            placeholder="6"
            invalid={Boolean(errors.palletCount)}
            required
          />
        </FormField>

        <FormField label="Required min temp (°C)" htmlFor="booking-min-temp" error={errors.requiredMinTemp}>
          <Input
            id="booking-min-temp"
            type="number"
            step="0.01"
            value={values.requiredMinTemp}
            onChange={(event) => updateField('requiredMinTemp', event.target.value)}
            invalid={Boolean(errors.requiredMinTemp)}
            required
          />
        </FormField>

        <FormField label="Required max temp (°C)" htmlFor="booking-max-temp" error={errors.requiredMaxTemp}>
          <Input
            id="booking-max-temp"
            type="number"
            step="0.01"
            value={values.requiredMaxTemp}
            onChange={(event) => updateField('requiredMaxTemp', event.target.value)}
            invalid={Boolean(errors.requiredMaxTemp)}
            required
          />
        </FormField>

        <FormField label="Origin" htmlFor="booking-origin" error={errors.origin}>
          <Input
            id="booking-origin"
            value={values.origin}
            onChange={(event) => updateField('origin', event.target.value)}
            invalid={Boolean(errors.origin)}
            required
          />
        </FormField>

        <FormField label="Destination" htmlFor="booking-destination" error={errors.destination}>
          <Input
            id="booking-destination"
            value={values.destination}
            onChange={(event) => updateField('destination', event.target.value)}
            invalid={Boolean(errors.destination)}
            required
          />
        </FormField>

        <FormField label="Urgency" htmlFor="booking-urgency" error={errors.urgency}>
          <Select
            id="booking-urgency"
            value={values.urgency}
            onChange={(event) => updateField('urgency', event.target.value as BookingFormValues['urgency'])}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </Select>
        </FormField>

        <FormField label="Delivery deadline" htmlFor="booking-delivery" error={errors.deliveryBy} hint="Optional">
          <Input
            id="booking-delivery"
            type="datetime-local"
            value={values.deliveryBy}
            onChange={(event) => updateField('deliveryBy', event.target.value)}
            invalid={Boolean(errors.deliveryBy)}
          />
        </FormField>

        <FormField
          label="Idempotency key"
          htmlFor="booking-idempotency-key"
          hint="Reuse the same key to safely retry an identical request."
          className="md:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="booking-idempotency-key"
              value={values.idempotencyKey}
              readOnly
              className="min-w-0 flex-1 font-mono text-xs"
            />
            <Button type="button" variant="secondary" size="sm" onClick={regenerateKey} disabled={pending}>
              <Icon name="plus" size={14} strokeWidth={2} />
              New key
            </Button>
          </div>
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Booking…' : 'Confirm Booking'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
