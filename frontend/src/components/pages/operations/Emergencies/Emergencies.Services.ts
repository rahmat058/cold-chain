import { z } from 'zod'
import type { CreateEmergencyPayload, Emergency, UpdateEmergencyPayload } from '@/services/emergencies'
import type { EmergencyFormValues } from './Emergencies.Types'

export const emergencyFormSchema: z.ZodType<EmergencyFormValues> = z.object({
  truckId: z.string().uuid('Select a truck.'),
  type: z.enum(['COOLING_FAILURE', 'TEMPERATURE_BREACH']),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  description: z.string().trim().min(1, 'Description is required.').max(1000, 'Description is too long.'),
  observedTemp: z
    .string()
    .trim()
    .refine((value) => value === '' || Number.isFinite(Number(value)), 'Enter a valid number.'),
})

export type EmergencyFormParseResult =
  { success: true; data: CreateEmergencyPayload } | { success: false; errors: Record<string, string> }

export function toEmergencyPayload(values: EmergencyFormValues): CreateEmergencyPayload {
  return {
    truckId: values.truckId,
    type: values.type,
    severity: values.severity,
    description: values.description.trim(),
    observedTemp: values.observedTemp.trim() === '' ? undefined : Number(values.observedTemp.trim()),
  }
}

export function toEmergencyUpdatePayload(values: EmergencyFormValues): UpdateEmergencyPayload {
  return {
    severity: values.severity,
    description: values.description.trim(),
    observedTemp: values.observedTemp.trim() === '' ? null : Number(values.observedTemp.trim()),
  }
}

export function emergencyToFormValues(emergency: Emergency): EmergencyFormValues {
  return {
    truckId: emergency.truckId,
    type: emergency.type,
    severity: emergency.severity,
    description: emergency.description,
    observedTemp: emergency.observedTemp === null ? '' : String(emergency.observedTemp),
  }
}

export function parseEmergencyForm(values: EmergencyFormValues): EmergencyFormParseResult {
  const result = emergencyFormSchema.safeParse(values)
  if (result.success) {
    return { success: true, data: toEmergencyPayload(result.data) }
  }

  const errors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!errors[key]) errors[key] = issue.message
  }
  return { success: false, errors }
}

export function emptyEmergencyForm(): EmergencyFormValues {
  return {
    truckId: '',
    type: 'COOLING_FAILURE',
    severity: 'HIGH',
    description: '',
    observedTemp: '',
  }
}
