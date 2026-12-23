import type { Prisma } from '@prisma/client'
import { prisma } from '../../src/bootstrap/database.js'

const TRUNCATE_SQL = `
TRUNCATE TABLE
  "AuditLog",
  "IdempotencyRecord",
  "TelemetryReading",
  "RescueAllocation",
  "RescuePlan",
  "Emergency",
  "BookingAllocation",
  "Booking",
  "Shipment",
  "TruckTemperatureZone",
  "Truck",
  "Hub"
CASCADE
`

export const resetDatabase = async (): Promise<void> => {
  await prisma.$executeRawUnsafe(TRUNCATE_SQL)
}

export type TestTruckStatus = 'AVAILABLE' | 'IN_TRANSIT' | 'OUT_OF_SERVICE' | 'MAINTENANCE'

export interface CreateTestTruckInput {
  truckNumber?: string
  totalCapacity?: number
  status?: TestTruckStatus
  origin?: string
  destination?: string
  latitude?: number
  longitude?: number
  temperatureZones?: Array<{ minTemp: number; maxTemp: number }>
}

export const createTestTruck = (overrides: CreateTestTruckInput = {}) =>
  prisma.truck.create({
    data: {
      truckNumber: overrides.truckNumber ?? 'TRUCK-001',
      totalCapacity: overrides.totalCapacity ?? 10,
      status: overrides.status ?? 'AVAILABLE',
      origin: overrides.origin ?? 'Dhaka',
      destination: overrides.destination ?? 'Chattogram',
      latitude: overrides.latitude ?? 23.8103,
      longitude: overrides.longitude ?? 90.4125,
      temperatureZones: {
        create: overrides.temperatureZones ?? [{ minTemp: -25, maxTemp: -15 }],
      },
    },
    include: { temperatureZones: true },
  })

export interface CreateBookedCargoInput {
  truckId: string
  reference?: string
  palletCount?: number
  requiredMinTemp?: number
  requiredMaxTemp?: number
  origin?: string
  destination?: string
}

export const createBookedCargo = async (input: CreateBookedCargoInput) => {
  const shipment = await prisma.shipment.create({
    data: {
      reference: input.reference ?? 'SHIP-TEST-001',
      palletCount: input.palletCount ?? 4,
      requiredMinTemp: input.requiredMinTemp ?? -22,
      requiredMaxTemp: input.requiredMaxTemp ?? -18,
      origin: input.origin ?? 'Dhaka',
      destination: input.destination ?? 'Chattogram',
      urgency: 'HIGH',
      status: 'BOOKED',
    },
  })
  const booking = await prisma.booking.create({
    data: {
      shipmentId: shipment.id,
      status: 'CONFIRMED',
      allocations: {
        create: [{ truckId: input.truckId, palletCount: input.palletCount ?? 4, status: 'ACTIVE' }],
      },
    },
    include: { allocations: true },
  })
  const allocation = booking.allocations[0]
  if (!allocation) throw new Error('Failed to create test allocation.')
  return { shipment, booking, allocation }
}

export const bookingPayload = (
  reference: string,
  palletCount: number,
  overrides: Partial<{
    requiredMinTemp: number
    requiredMaxTemp: number
    origin: string
    destination: string
    urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    deliveryBy: string
  }> = {},
) => ({
  shipment: {
    reference,
    palletCount,
    requiredMinTemp: overrides.requiredMinTemp ?? -22,
    requiredMaxTemp: overrides.requiredMaxTemp ?? -18,
    origin: overrides.origin ?? 'Dhaka',
    destination: overrides.destination ?? 'Chattogram',
    ...(overrides.urgency ? { urgency: overrides.urgency } : {}),
    ...(overrides.deliveryBy ? { deliveryBy: overrides.deliveryBy } : {}),
  },
})

export const auditWhere = (where: Prisma.AuditLogWhereInput) => prisma.auditLog.findMany({ where })
