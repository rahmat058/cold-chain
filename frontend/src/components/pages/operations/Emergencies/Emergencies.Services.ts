import { z } from 'zod'
import type { CreateEmergencyPayload } from '@/services/emergencies'
import type { EmergencyFormValues } from './Emergencies.Types'

const finiteNumber = z.number().refine((value) => Number.isFinite(value), 'Enter a valid number.')

const emergencyFormSchema = z.object({
  truckId: z.string().uuid('Select a truck.'),
  type: z.enum(['COOLING_FAILURE', 'TEMPERATURE_BREACH']),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  description: z.string().trim().min(1, 'Description is required.').max(1000, 'Description is too long.'),
  observedTemp: finiteNumber.optional(),
})

export type EmergencyFormParseResult =
  { success: true; data: CreateEmergencyPayload } | { success: false; errors: Record<string, string> }

const parseNumber = (value: string): number => {
  const trimmed = value.trim()
  return trimmed === '' ? Number.NaN : Number(trimmed)
}

export function parseEmergencyForm(values: EmergencyFormValues): EmergencyFormParseResult {
  const result = emergencyFormSchema.safeParse({
    truckId: values.truckId,
    type: values.type,
    severity: values.severity,
    description: values.description.trim(),
    observedTemp: values.observedTemp.trim() === '' ? undefined : parseNumber(values.observedTemp),
  })

  if (!result.success) {
    const errors: Record<string, string> = {}
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      if (!errors[key]) errors[key] = issue.message
    }
    return { success: false, errors }
  }

  return { success: true, data: result.data }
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
