'use client'

import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Icon, Input, Select } from '@/components/atoms'
import { DateTimePicker, FormField, LocationPicker } from '@/components/molecules'
import { generateIdempotencyKey } from '@/utils/Idempotency.Utils'
import { bookingEditFormSchema, bookingFormSchema, toBookingPayload } from '../Bookings.Services'
import type { BookingFormProps, BookingFormValues } from '../Bookings.Types'

const urgencyOptions = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

export function BookingForm({ mode, initialValues, pending, serverError, onCancel, onSubmit }: BookingFormProps) {
  const isEdit = mode === 'edit'
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(isEdit ? bookingEditFormSchema : bookingFormSchema),
    defaultValues: initialValues,
    mode: 'onSubmit',
  })

  return (
    <form
      onSubmit={handleSubmit((values) => onSubmit(toBookingPayload(values), values.idempotencyKey))}
      className="space-y-5"
      noValidate>
      {serverError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {serverError}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField label="Shipment reference" htmlFor="booking-reference" error={errors.reference?.message}>
          <Input
            id="booking-reference"
            placeholder="SHIP-2026-1004"
            invalid={Boolean(errors.reference)}
            disabled={pending}
            {...register('reference')}
          />
        </FormField>

        <FormField label="Capacity (pallets)" htmlFor="booking-pallets" error={errors.palletCount?.message}>
          <Input
            id="booking-pallets"
            type="number"
            min="1"
            step="1"
            placeholder="6"
            invalid={Boolean(errors.palletCount)}
            disabled={pending}
            {...register('palletCount')}
          />
        </FormField>

        <FormField
          label="Required temperature range min (°C)"
          htmlFor="booking-min-temp"
          error={errors.requiredMinTemp?.message}>
          <Input
            id="booking-min-temp"
            type="number"
            step="0.01"
            invalid={Boolean(errors.requiredMinTemp)}
            disabled={pending}
            {...register('requiredMinTemp')}
          />
        </FormField>

        <FormField
          label="Required temperature range max (°C)"
          htmlFor="booking-max-temp"
          error={errors.requiredMaxTemp?.message}>
          <Input
            id="booking-max-temp"
            type="number"
            step="0.01"
            invalid={Boolean(errors.requiredMaxTemp)}
            disabled={pending}
            {...register('requiredMaxTemp')}
          />
        </FormField>

        <FormField label="Origin" htmlFor="booking-origin" error={errors.origin?.message}>
          <Controller
            control={control}
            name="origin"
            render={({ field }) => (
              <LocationPicker
                id="booking-origin"
                value={field.value}
                placeholder="Select origin district"
                invalid={Boolean(errors.origin)}
                disabled={pending}
                onSelect={field.onChange}
              />
            )}
          />
        </FormField>

        <FormField label="Destination" htmlFor="booking-destination" error={errors.destination?.message}>
          <Controller
            control={control}
            name="destination"
            render={({ field }) => (
              <LocationPicker
                id="booking-destination"
                value={field.value}
                placeholder="Select destination district"
                invalid={Boolean(errors.destination)}
                disabled={pending}
                onSelect={field.onChange}
              />
            )}
          />
        </FormField>

        <FormField label="Urgency" htmlFor="booking-urgency" error={errors.urgency?.message}>
          <Controller
            control={control}
            name="urgency"
            render={({ field }) => (
              <Select
                id="booking-urgency"
                value={field.value}
                onValueChange={field.onChange}
                options={urgencyOptions}
                invalid={Boolean(errors.urgency)}
                disabled={pending}
              />
            )}
          />
        </FormField>

        <FormField
          label="Delivery deadline"
          htmlFor="booking-delivery"
          error={errors.deliveryBy?.message}
          hint="Optional">
          <Controller
            control={control}
            name="deliveryBy"
            render={({ field }) => (
              <DateTimePicker
                id="booking-delivery"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={Boolean(errors.deliveryBy)}
                disabled={pending}
                placeholder="Select delivery deadline"
              />
            )}
          />
        </FormField>

        {!isEdit ? (
          <FormField
            label="Idempotency key"
            htmlFor="booking-idempotency-key"
            error={errors.idempotencyKey?.message}
            hint="Edit or reuse the same key to safely retry an identical request."
            className="md:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <Controller
                control={control}
                name="idempotencyKey"
                render={({ field }) => (
                  <Input
                    id="booking-idempotency-key"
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
        <Button type="submit" disabled={pending}>
          {pending ? (isEdit ? 'Saving…' : 'Booking…') : isEdit ? 'Save Changes' : 'Confirm Booking'}
        </Button>
        <Button type="button" variant="destructive" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
