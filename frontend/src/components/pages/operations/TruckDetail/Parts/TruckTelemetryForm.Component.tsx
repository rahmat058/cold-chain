'use client'

import { useEffect } from 'react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Badge, Button, Icon, Input, LinkButton } from '@/components/atoms'
import { FormField } from '@/components/molecules'
import { formatDateTime, formatShortId } from '@/utils/Format.Utils'
import { generateIdempotencyKey } from '@/utils/Idempotency.Utils'
import { emergencySeverityMeta, truckStatusMeta } from '@/utils/Status.Utils'
import type { TruckTelemetryFormProps, TruckTelemetryFormValues } from '../TruckDetail.Types'
import { TruckSectionHeading } from './TruckSectionHeading.Component'

const telemetryFormSchema: z.ZodType<TruckTelemetryFormValues> = z.object({
  observedTemp: z
    .string()
    .trim()
    .min(1, 'Observed temperature is required.')
    .refine((value) => Number.isFinite(Number(value)), 'Enter a valid temperature.'),
  source: z.string().trim().max(100, 'Source must be 100 characters or fewer.'),
  idempotencyKey: z
    .string()
    .trim()
    .min(1, 'Idempotency key is required.')
    .max(200, 'Idempotency key must be 200 characters or fewer.'),
})

export function TruckTelemetryForm({ result, apiError, isSubmitting, onSubmit }: TruckTelemetryFormProps) {
  const [defaultValues] = useState<TruckTelemetryFormValues>(() => ({
    observedTemp: '',
    source: '',
    idempotencyKey: generateIdempotencyKey(),
  }))
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TruckTelemetryFormValues>({
    resolver: zodResolver(telemetryFormSchema),
    defaultValues,
    mode: 'onSubmit',
  })

  useEffect(() => {
    if (!result) return
    setValue('idempotencyKey', generateIdempotencyKey(), { shouldValidate: false })
  }, [result, setValue])

  const submit = (values: TruckTelemetryFormValues) => {
    const source = values.source.trim()
    onSubmit(
      {
        observedTemp: Number(values.observedTemp.trim()),
        ...(source === '' ? {} : { source }),
      },
      values.idempotencyKey.trim(),
    )
  }

  return (
    <section
      className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card"
      aria-labelledby="truck-telemetry-title">
      <TruckSectionHeading
        icon={<Icon name="thermometer" size={18} strokeWidth={1.9} />}
        title="Record telemetry"
        titleId="truck-telemetry-title"
        description="Submit a temperature reading. Breaches create or link a temperature-breach disruption."
      />

      <form className="space-y-4" onSubmit={handleSubmit(submit)} noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Observed temperature (°C)"
            htmlFor="telemetry-observed-temp"
            error={errors.observedTemp?.message}>
            <Input
              id="telemetry-observed-temp"
              type="number"
              step="0.01"
              placeholder="-20"
              invalid={Boolean(errors.observedTemp)}
              disabled={isSubmitting}
              {...register('observedTemp')}
            />
          </FormField>

          <FormField
            label="Source (optional)"
            htmlFor="telemetry-source"
            hint="Sensor or device identifier, max 100 characters."
            error={errors.source?.message}>
            <Input
              id="telemetry-source"
              placeholder="sensor-1"
              invalid={Boolean(errors.source)}
              disabled={isSubmitting}
              {...register('source')}
            />
          </FormField>
        </div>

        <FormField
          label="Idempotency key"
          htmlFor="telemetry-idempotency-key"
          hint="Edit or reuse the same key to safely retry an identical reading."
          error={errors.idempotencyKey?.message}>
          <div className="flex flex-wrap items-center gap-2">
            <Controller
              control={control}
              name="idempotencyKey"
              render={({ field }) => (
                <Input
                  id="telemetry-idempotency-key"
                  value={field.value}
                  onChange={field.onChange}
                  className="min-w-0 flex-1 font-mono text-xs"
                  disabled={isSubmitting}
                />
              )}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setValue('idempotencyKey', generateIdempotencyKey(), { shouldValidate: true })}
              disabled={isSubmitting}>
              <Icon name="rotate-ccw" size={14} strokeWidth={2} />
              New key
            </Button>
          </div>
        </FormField>

        {apiError ? (
          <p
            className="m-0 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-relaxed font-medium text-rose-700"
            role="alert">
            <Icon name="octagon-x" size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-rose-600" />
            <span>{apiError}</span>
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <Button type="submit" disabled={isSubmitting}>
            <Icon
              name={isSubmitting ? 'loader' : 'thermometer'}
              size={16}
              strokeWidth={2}
              className={isSubmitting ? 'animate-spin motion-reduce:animate-none' : undefined}
            />
            {isSubmitting ? 'Recording…' : 'Record telemetry'}
          </Button>
        </div>
      </form>

      {result ? (
        result.breach ? (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4" role="alert" aria-live="assertive">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white shadow-soft">
                <Icon name="alert-triangle" size={16} strokeWidth={2} />
              </span>
              <p className="m-0 text-sm font-bold text-rose-800">Temperature breach detected</p>
              {result.severity ? (
                <Badge
                  label={`${emergencySeverityMeta[result.severity].label} severity`}
                  tone={emergencySeverityMeta[result.severity].tone}
                />
              ) : null}
              <Badge
                label={truckStatusMeta[result.truckStatus].label}
                tone={truckStatusMeta[result.truckStatus].tone}
              />
            </div>
            <p className="mt-2 mb-0 text-xs leading-relaxed text-rose-700">
              Reading {result.observedTemp}°C was recorded at {formatDateTime(result.recordedAt)}. Truck status is now{' '}
              {truckStatusMeta[result.truckStatus].label}.
              {result.affectedShipments.length > 0
                ? ` ${result.affectedShipments.length} affected shipment${result.affectedShipments.length === 1 ? '' : 's'} · ${result.affectedShipments.reduce((sum, shipment) => sum + shipment.affectedPallets, 0)} pallets.`
                : ''}
            </p>
            <p className="mt-2 mb-0 text-2xs text-rose-600">
              Telemetry {formatShortId(result.telemetryId)}
              {result.disruption ? ` · Disruption ${formatShortId(result.disruption.id)}` : ''}
            </p>
            {result.disruption ? (
              <LinkButton
                href={`/emergencies/${result.disruption.id}`}
                variant="outline"
                size="sm"
                className="mt-3 border-rose-300 bg-white text-rose-700 hover:bg-rose-100">
                View disruption
                <Icon name="arrow-right" size={14} strokeWidth={2} />
              </LinkButton>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4" role="status">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-green text-white shadow-soft">
                <Icon name="circle-check" size={16} strokeWidth={2} />
              </span>
              <p className="m-0 text-sm font-bold text-emerald-800">No breach detected</p>
              <Badge
                label={truckStatusMeta[result.truckStatus].label}
                tone={truckStatusMeta[result.truckStatus].tone}
              />
            </div>
            <p className="mt-2 mb-0 text-xs leading-relaxed text-emerald-800">
              Reading {result.observedTemp}°C was recorded at {formatDateTime(result.recordedAt)} within the required
              temperature range.
            </p>
            <p className="mt-2 mb-0 text-2xs text-emerald-700">Telemetry {formatShortId(result.telemetryId)}</p>
          </div>
        )
      ) : null}
    </section>
  )
}
