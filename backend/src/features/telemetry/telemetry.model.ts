import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'

export const findTruckForTelemetry = (truckId: string, client: DatabaseClient = prisma) =>
  client.truck.findUnique({
    where: { id: truckId },
    include: { temperatureZones: true },
  })

export type TelemetryTruckRecord = Prisma.TruckGetPayload<{ include: { temperatureZones: true } }>

export const createTelemetryReadingRecord = (
  input: {
    truckId: string
    observedTemp: number
    recordedAt: Date
    source: string
    breach: boolean
    emergencyId: string | null
  },
  client: DatabaseClient = prisma,
) =>
  client.telemetryReading.create({
    data: {
      truckId: input.truckId,
      observedTemp: input.observedTemp,
      recordedAt: input.recordedAt,
      source: input.source,
      breach: input.breach,
      emergencyId: input.emergencyId,
    },
  })
