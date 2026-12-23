import { createHash } from 'node:crypto'
import type { Prisma } from '@prisma/client'
import { prisma } from '../bootstrap/database.js'
import type { EmergencyType, Severity } from '../features/emergencies/emergencies.types.js'
import { PLANNER_VERSION, buildRescuePlanDraft } from '../features/rescue/rescue.planner.js'
import { TRIAGE_ASSISTANT_VERSION, localTriageAssistant } from '../features/rescue/rescue.triage.js'
import type {
  AffectedCargoUnit,
  AffectedShipmentSnapshot,
  PlanningTruck,
  RescuePlanDraft,
  TriageAssistantResult,
} from '../features/rescue/rescue.types.js'
import { hashRequest } from '../shared/idempotency.js'
import { toNumber, toRequiredNumber } from '../shared/numbers.js'
import { compareStableStrings } from '../shared/routing.js'

const DEFAULT_SEED_COUNT = 20
const MIN_SEED_COUNT = 5
const MAX_SEED_COUNT = 10_000
const SEED_PLAN_CANDIDATE_POOL_SIZE = 24

const SEED_BASE_TIME = new Date('2026-12-16T00:00:00.000Z').getTime()

const SEED_TIMESTAMPS = {
  emergencyCreatedAt: new Date('2026-12-17T08:40:00.000Z'),
  breachCreatedAt: new Date('2026-12-17T09:15:00.000Z'),
  idempotencyCreatedAt: new Date('2026-12-16T07:10:00.000Z'),
}

const SEED_IDS = {
  emergencyCooling: 'a1111111-1111-4111-8111-111111111111',
  emergencyBreach: 'a2222222-2222-4222-8222-222222222222',
  rescuePlan: 'b1111111-1111-4111-8111-111111111111',
  rescuePlanBreach: 'b2222222-2222-4222-8222-222222222222',
  telemetryBreach: 'c1111111-1111-4111-8111-111111111111',
  auditPrefix: 'd0000001-0000-4000-8000-',
} as const

type SeedTruckStatus = 'AVAILABLE' | 'IN_TRANSIT' | 'OUT_OF_SERVICE' | 'MAINTENANCE'
type SeedShipmentStatus = 'DRAFT' | 'BOOKED'
type SeedUrgency = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

interface SeedTemperatureZone {
  minTemp: number
  maxTemp: number
}

interface SeedTruckSpec {
  index: number
  truckNumber: string
  totalCapacity: number
  status: SeedTruckStatus
  origin: string
  destination: string
  region: string
  latitude: number
  longitude: number
  temperatureZones: SeedTemperatureZone[]
}

interface SeedShipmentSpec {
  reference: string
  palletCount: number
  requiredMinTemp: number
  requiredMaxTemp: number
  origin: string
  destination: string
  urgency: SeedUrgency
  status: SeedShipmentStatus
  deliveryBy: Date
}

interface SeedBookingSpec {
  reference: string
  truckNumber: string
  palletCount: number
  origin: string
  destination: string
}

interface SeededTruck extends SeedTruckSpec {
  id: string
}

interface SeededShipment extends SeedShipmentSpec {
  id: string
}

interface PlannedBooking {
  reference: string
  shipmentId: string
  truckId: string
  truckNumber: string
  palletCount: number
  origin: string
  destination: string
}

interface SeededBooking extends PlannedBooking {
  bookingId: string
  allocationId: string
}

interface GeneratedEmergencyScenario {
  truck: SeededTruck
  booking: SeededBooking
  shipment: SeededShipment
  emergencyId: string
  type: EmergencyType
  severity: Severity
  observedTemp: number | null
  description: string
  createdAt: Date
  affectedShipments: AffectedShipmentSnapshot[]
}

interface SeedPlanSummary {
  planId: string
  emergencyId: string
  key: string
  complete: boolean
  totalAffectedPallets: number
  coveredPallets: number
  candidateCount: number
  rejectedCandidateCount: number
  createdAt: Date
}

interface SeedAuditRecord {
  id: string
  actor: string
  action: string
  entityType: string
  entityId: string
  metadata?: Prisma.InputJsonValue
  createdAt: Date
}

const HUBS = [
  {
    code: 'HUB-DAC',
    name: 'Dhaka',
    region: 'Dhaka Division',
    latitude: 23.8103,
    longitude: 90.4125,
  },
  {
    code: 'HUB-CGP',
    name: 'Chattogram',
    region: 'Chattogram Division',
    latitude: 22.3569,
    longitude: 91.7832,
  },
  {
    code: 'HUB-ZYL',
    name: 'Sylhet',
    region: 'Sylhet Division',
    latitude: 24.8949,
    longitude: 91.8687,
  },
  {
    code: 'HUB-KHL',
    name: 'Khulna',
    region: 'Khulna Division',
    latitude: 22.8456,
    longitude: 89.5403,
  },
] as const

const CURATED_FLEET: SeedTruckSpec[] = [
  {
    index: 1,
    truckNumber: 'TRUCK-001',
    totalCapacity: 10,
    status: 'OUT_OF_SERVICE',
    origin: 'Dhaka',
    destination: 'Chattogram',
    region: 'Dhaka Division',
    latitude: 23.8103,
    longitude: 90.4125,
    temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  },
  {
    index: 2,
    truckNumber: 'TRUCK-002',
    totalCapacity: 8,
    status: 'MAINTENANCE',
    origin: 'Dhaka',
    destination: 'Chattogram',
    region: 'Dhaka Division',
    latitude: 23.6238,
    longitude: 90.4992,
    temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
  },
  {
    index: 3,
    truckNumber: 'TRUCK-003',
    totalCapacity: 12,
    status: 'AVAILABLE',
    origin: 'Dhaka',
    destination: 'Chattogram',
    region: 'Chattogram Division',
    latitude: 23.4607,
    longitude: 91.1809,
    temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  },
  {
    index: 4,
    truckNumber: 'TRUCK-004',
    totalCapacity: 10,
    status: 'AVAILABLE',
    origin: 'Dhaka',
    destination: 'Sylhet',
    region: 'Sylhet Division',
    latitude: 24.8949,
    longitude: 91.8687,
    temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
  },
  {
    index: 5,
    truckNumber: 'TRUCK-005',
    totalCapacity: 8,
    status: 'MAINTENANCE',
    origin: 'Dhaka',
    destination: 'Khulna',
    region: 'Khulna Division',
    latitude: 22.8456,
    longitude: 89.5403,
    temperatureZones: [{ minTemp: -22, maxTemp: -18 }],
  },
]

const GENERATED_ROUTES = [
  { origin: 'Dhaka', destination: 'Chattogram' },
  { origin: 'Dhaka', destination: 'Sylhet' },
  { origin: 'Chattogram', destination: 'Dhaka' },
  { origin: 'Dhaka', destination: 'Khulna' },
] as const

const GENERATED_ZONES: SeedTemperatureZone[] = [
  { minTemp: -25, maxTemp: -15 },
  { minTemp: 2, maxTemp: 8 },
  { minTemp: -22, maxTemp: -18 },
  { minTemp: 15, maxTemp: 25 },
  { minTemp: 2, maxTemp: 8 },
]

const GENERATED_CAPACITIES = [12, 16, 10, 20, 8] as const

const GENERATED_EMERGENCY_TYPES: EmergencyType[] = [
  'COOLING_FAILURE',
  'TEMPERATURE_BREACH',
  'DELAY',
  'BREAKDOWN',
  'DELAY',
]

const GENERATED_URGENCIES: SeedUrgency[] = ['HIGH', 'MEDIUM', 'LOW', 'CRITICAL']

const EMERGENCY_SEVERITY: Record<EmergencyType, Severity> = {
  COOLING_FAILURE: 'CRITICAL',
  TEMPERATURE_BREACH: 'HIGH',
  BREAKDOWN: 'HIGH',
  DELAY: 'MEDIUM',
}

const seedUuidFromKey = (key: string): string => {
  const hex = createHash('sha1').update(`coldchain-seed:${key}`).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

const cycleValue = <T>(values: readonly T[], index: number): T => {
  if (values.length === 0) {
    throw new Error('Seed cycle list must not be empty.')
  }
  const normalized = ((index % values.length) + values.length) % values.length
  const value = values[normalized]
  if (value === undefined) {
    throw new Error('Seed cycle lookup failed.')
  }
  return value
}

const mustGet = <K, V>(map: Map<K, V>, key: K, label: string): V => {
  const value = map.get(key)
  if (value === undefined) {
    throw new Error(`Missing seeded ${label}: ${String(key)}`)
  }
  return value
}

const runInChunks = async <T, R>(items: T[], chunkSize: number, handler: (item: T) => Promise<R>): Promise<R[]> => {
  const results: R[] = []
  for (let start = 0; start < items.length; start += chunkSize) {
    const chunk = items.slice(start, start + chunkSize)
    const chunkResults = await Promise.all(chunk.map((item) => handler(item)))
    results.push(...chunkResults)
  }
  return results
}

const parseSeedCount = (): number => {
  let raw: string | undefined = process.env.SEED_COUNT
  const argv = process.argv.slice(2)
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === undefined || arg === '--') continue
    if (arg === '--count') {
      const next = argv[index + 1]
      if (next === undefined) {
        throw new Error(
          `Missing value for --count. Provide an integer between ${MIN_SEED_COUNT} and ${MAX_SEED_COUNT}.`,
        )
      }
      raw = next
      index += 1
      continue
    }
    if (arg.startsWith('--count=')) {
      raw = arg.slice('--count='.length)
      continue
    }
    if (arg.startsWith('-')) {
      throw new Error(`Unknown seed option "${arg}". Use --count <n>, --count=<n>, a positional number, or SEED_COUNT.`)
    }
    raw = arg
  }
  if (raw === undefined || raw.trim() === '') return DEFAULT_SEED_COUNT
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < MIN_SEED_COUNT || parsed > MAX_SEED_COUNT) {
    throw new Error(
      `Seed count must be an integer between ${MIN_SEED_COUNT} and ${MAX_SEED_COUNT}; received "${raw}". Use: pnpm db:seed <number> (or --count <number> / SEED_COUNT).`,
    )
  }
  return parsed
}

const findHubByName = (name: string) => {
  const hub = HUBS.find((entry) => entry.name.toLowerCase() === name.trim().toLowerCase())
  if (!hub) {
    throw new Error(`Unknown seed hub: ${name}`)
  }
  return hub
}

const truckNumberForIndex = (index: number): string => `TRUCK-${String(index).padStart(3, '0')}`

const generatedBookingReference = (index: number): string => `SHIP-SEED-${1000 + index + 1}`

const generatedEmergencyTypeForIndex = (index: number): EmergencyType =>
  index < 6 ? 'DELAY' : cycleValue(GENERATED_EMERGENCY_TYPES, index - 6)

const statusForEmergencyType = (type: EmergencyType): SeedTruckStatus => {
  if (type === 'COOLING_FAILURE' || type === 'BREAKDOWN') return 'OUT_OF_SERVICE'
  if (type === 'TEMPERATURE_BREACH') return 'MAINTENANCE'
  return 'AVAILABLE'
}

const buildTemperatureRange = (zone: SeedTemperatureZone): { requiredMinTemp: number; requiredMaxTemp: number } => ({
  requiredMinTemp: zone.minTemp + 1,
  requiredMaxTemp: zone.maxTemp - 1,
})

const buildFleet = (count: number): SeedTruckSpec[] => {
  const fleet = CURATED_FLEET.map((truck) => ({
    ...truck,
    temperatureZones: truck.temperatureZones.map((zone) => ({ ...zone })),
  }))
  for (let index = 6; index <= count; index += 1) {
    const route = cycleValue(GENERATED_ROUTES, index - 6)
    const zone = cycleValue(GENERATED_ZONES, index - 6)
    const capacity = cycleValue(GENERATED_CAPACITIES, index - 6)
    const originHub = findHubByName(route.origin)
    const destinationHub = findHubByName(route.destination)
    const jitter = ((index % 7) - 3) * 0.06
    const emergencyType = generatedEmergencyTypeForIndex(index)
    fleet.push({
      index,
      truckNumber: truckNumberForIndex(index),
      totalCapacity: capacity,
      status: statusForEmergencyType(emergencyType),
      origin: route.origin,
      destination: route.destination,
      region: originHub.region,
      latitude: Number((destinationHub.latitude + jitter).toFixed(6)),
      longitude: Number((destinationHub.longitude + jitter).toFixed(6)),
      temperatureZones: [{ ...zone }],
    })
  }
  return fleet
}

const buildShipmentPlan = (
  count: number,
  fleet: SeedTruckSpec[],
): { shipments: SeedShipmentSpec[]; bookings: SeedBookingSpec[] } => {
  const shipments: SeedShipmentSpec[] = [
    {
      reference: 'SHIP-SEED-1001',
      palletCount: 8,
      requiredMinTemp: -22,
      requiredMaxTemp: -18,
      origin: 'Dhaka',
      destination: 'Chattogram',
      urgency: 'HIGH',
      status: 'BOOKED',
      deliveryBy: new Date('2026-12-26T12:00:00.000Z'),
    },
    {
      reference: 'SHIP-SEED-1002',
      palletCount: 4,
      requiredMinTemp: 2,
      requiredMaxTemp: 8,
      origin: 'Dhaka',
      destination: 'Chattogram',
      urgency: 'MEDIUM',
      status: 'BOOKED',
      deliveryBy: new Date('2026-12-24T16:30:00.000Z'),
    },
    {
      reference: 'SHIP-SEED-1003',
      palletCount: 6,
      requiredMinTemp: -22,
      requiredMaxTemp: -18,
      origin: 'Dhaka',
      destination: 'Khulna',
      urgency: 'HIGH',
      status: 'DRAFT',
      deliveryBy: new Date('2026-12-27T09:00:00.000Z'),
    },
  ]
  const bookings: SeedBookingSpec[] = [
    {
      reference: 'SHIP-SEED-1001',
      truckNumber: 'TRUCK-001',
      palletCount: 8,
      origin: 'Dhaka',
      destination: 'Chattogram',
    },
    {
      reference: 'SHIP-SEED-1002',
      truckNumber: 'TRUCK-002',
      palletCount: 4,
      origin: 'Dhaka',
      destination: 'Chattogram',
    },
  ]

  for (let index = 3; index <= count; index += 1) {
    const truck = fleet[index - 1]
    if (!truck) {
      throw new Error(`Missing fleet entry for booking index ${index}.`)
    }
    const zone = truck.temperatureZones[0]
    if (!zone) {
      throw new Error(`Missing temperature zone for ${truck.truckNumber}.`)
    }
    const reference = generatedBookingReference(index)
    const palletCount = index === 3 ? 4 : Math.min(2 + ((index * 3) % 7), Math.max(1, truck.totalCapacity - 4))
    const { requiredMinTemp, requiredMaxTemp } = buildTemperatureRange(zone)
    shipments.push({
      reference,
      palletCount,
      requiredMinTemp,
      requiredMaxTemp,
      origin: truck.origin,
      destination: truck.destination,
      urgency: cycleValue(GENERATED_URGENCIES, index - 3),
      status: 'BOOKED',
      deliveryBy: new Date(SEED_BASE_TIME + (8 * 24 + (index - 3) * 6) * 3_600_000),
    })
    bookings.push({
      reference,
      truckNumber: truck.truckNumber,
      palletCount,
      origin: truck.origin,
      destination: truck.destination,
    })
  }

  return { shipments, bookings }
}

const buildAffectedUnits = (booking: SeededBooking, shipment: SeededShipment): AffectedCargoUnit[] => [
  {
    sourceAllocationId: booking.allocationId,
    shipmentId: shipment.id,
    shipmentReference: shipment.reference,
    palletCount: booking.palletCount,
    requiredMinTemp: shipment.requiredMinTemp,
    requiredMaxTemp: shipment.requiredMaxTemp,
    origin: shipment.origin,
    destination: shipment.destination,
  },
]

const buildAffectedShipments = (units: AffectedCargoUnit[]): AffectedShipmentSnapshot[] => {
  const grouped = new Map<string, AffectedShipmentSnapshot>()
  for (const unit of units) {
    const existing = grouped.get(unit.shipmentId)
    if (existing) {
      existing.affectedPallets += unit.palletCount
      continue
    }
    grouped.set(unit.shipmentId, {
      shipmentId: unit.shipmentId,
      shipmentReference: unit.shipmentReference,
      affectedPallets: unit.palletCount,
      requiredMinTemp: unit.requiredMinTemp,
      requiredMaxTemp: unit.requiredMaxTemp,
    })
  }
  return [...grouped.values()].sort((a, b) => compareStableStrings(a.shipmentReference, b.shipmentReference))
}

const ensureConfirmedBookings = async (planned: PlannedBooking[]): Promise<SeededBooking[]> => {
  const shipmentIds = planned.map((entry) => entry.shipmentId)
  const existingBookings =
    shipmentIds.length === 0
      ? []
      : await prisma.booking.findMany({
          where: { shipmentId: { in: shipmentIds }, status: 'CONFIRMED' },
          include: { allocations: true },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        })

  const existingByShipment = new Map<string, (typeof existingBookings)[number]>()
  for (const booking of existingBookings) {
    if (!existingByShipment.has(booking.shipmentId)) {
      existingByShipment.set(booking.shipmentId, booking)
    }
  }

  const bookingsToCreate: Prisma.BookingCreateManyInput[] = []
  const allocationUpserts: Array<{ id: string; bookingId: string; truckId: string; palletCount: number }> = []
  const releasedAllocationIds: string[] = []
  const seeded: SeededBooking[] = []

  for (const plan of planned) {
    const existing = existingByShipment.get(plan.shipmentId)
    const bookingId = existing?.id ?? seedUuidFromKey(`booking:${plan.reference}`)
    if (!existing) {
      bookingsToCreate.push({ id: bookingId, shipmentId: plan.shipmentId, status: 'CONFIRMED' })
    }
    const existingAllocation = existing?.allocations.find(
      (allocation) => allocation.status === 'ACTIVE' && allocation.truckId === plan.truckId,
    )
    const allocationId = existingAllocation?.id ?? seedUuidFromKey(`booking-allocation:${plan.reference}`)
    if (existing) {
      for (const allocation of existing.allocations) {
        if (allocation.status === 'ACTIVE' && allocation.id !== allocationId) {
          releasedAllocationIds.push(allocation.id)
        }
      }
    }
    allocationUpserts.push({
      id: allocationId,
      bookingId,
      truckId: plan.truckId,
      palletCount: plan.palletCount,
    })
    seeded.push({ ...plan, bookingId, allocationId })
  }

  if (bookingsToCreate.length > 0) {
    await prisma.booking.createMany({ data: bookingsToCreate, skipDuplicates: true })
  }
  await runInChunks(allocationUpserts, 25, (allocation) =>
    prisma.bookingAllocation.upsert({
      where: { id: allocation.id },
      update: {
        bookingId: allocation.bookingId,
        truckId: allocation.truckId,
        palletCount: allocation.palletCount,
        status: 'ACTIVE',
        releasedAt: null,
      },
      create: {
        id: allocation.id,
        bookingId: allocation.bookingId,
        truckId: allocation.truckId,
        palletCount: allocation.palletCount,
        status: 'ACTIVE',
      },
    }),
  )
  if (releasedAllocationIds.length > 0) {
    await prisma.bookingAllocation.updateMany({
      where: { id: { in: releasedAllocationIds } },
      data: { status: 'RELEASED', releasedAt: new Date(SEED_BASE_TIME) },
    })
  }

  return seeded
}

const buildPlanningTrucks = async (seededTruckIds: string[]): Promise<PlanningTruck[]> => {
  const [records, bookingAllocations, rescueAllocations] = await Promise.all([
    prisma.truck.findMany({
      where: { id: { in: seededTruckIds } },
      include: { temperatureZones: true },
      orderBy: { truckNumber: 'asc' },
    }),
    prisma.bookingAllocation.findMany({
      where: {
        status: 'ACTIVE',
        booking: { status: { in: ['CONFIRMED', 'DISRUPTED'] } },
      },
      select: { truckId: true, palletCount: true },
    }),
    prisma.rescueAllocation.findMany({
      where: { status: { in: ['RESERVED', 'DISPATCHED'] } },
      select: { truckId: true, palletCount: true },
    }),
  ])

  const allocatedByTruck = new Map<string, number>()
  for (const allocation of [...bookingAllocations, ...rescueAllocations]) {
    allocatedByTruck.set(allocation.truckId, (allocatedByTruck.get(allocation.truckId) ?? 0) + allocation.palletCount)
  }

  return records.map((truck) => ({
    id: truck.id,
    truckNumber: truck.truckNumber,
    status: truck.status,
    origin: truck.origin,
    destination: truck.destination,
    latitude: toNumber(truck.latitude),
    longitude: toNumber(truck.longitude),
    temperatureZones: truck.temperatureZones.map((zone) => ({
      minTemp: toRequiredNumber(zone.minTemp),
      maxTemp: toRequiredNumber(zone.maxTemp),
    })),
    availablePallets: Math.max(0, truck.totalCapacity - (allocatedByTruck.get(truck.id) ?? 0)),
  }))
}

const seedLegacyAudit = async (
  index: number,
  entry: {
    actor: string
    action: string
    entityType: string
    entityId: string
    metadata?: Prisma.InputJsonValue
    createdAt: Date
  },
) => {
  const id = `${SEED_IDS.auditPrefix}${String(index).padStart(12, '0')}`
  await prisma.auditLog.upsert({
    where: { id },
    update: {
      actor: entry.actor,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      metadata: entry.metadata,
    },
    create: {
      id,
      actor: entry.actor,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      metadata: entry.metadata,
      createdAt: entry.createdAt,
    },
  })
}

const seedRescuePlan = async (input: {
  id: string
  emergencyId: string
  draft: RescuePlanDraft
  assistant: TriageAssistantResult
  createdAt?: Date
}) => {
  const explanation = {
    complete: input.draft.complete,
    totalAffectedPallets: input.draft.totalAffectedPallets,
    coveredPallets: input.draft.coveredPallets,
    candidates: input.draft.candidates,
    rejectedCandidates: input.draft.rejectedCandidates,
    limitations: input.draft.limitations,
    affectedShipments: input.draft.affectedShipments,
    assistant: input.assistant,
  } as unknown as Prisma.InputJsonValue
  const allocationCreates = input.draft.allocations.map((allocation, index) => ({
    id: seedUuidFromKey(`rescue-allocation:${input.id}:${index}`),
    truckId: allocation.truckId,
    shipmentId: allocation.shipmentId,
    palletCount: allocation.palletCount,
    status: 'PROPOSED' as const,
    sourceAllocationId: allocation.sourceAllocationId,
  }))

  await prisma.rescuePlan.upsert({
    where: { id: input.id },
    update: {
      emergencyId: input.emergencyId,
      status: 'PENDING_APPROVAL',
      revision: 1,
      plannerVersion: PLANNER_VERSION,
      score: input.draft.candidates[0]?.score ?? null,
      explanation,
      approvedBy: null,
      decisionReason: null,
      allocations: {
        deleteMany: {},
        create: allocationCreates,
      },
    },
    create: {
      id: input.id,
      emergencyId: input.emergencyId,
      status: 'PENDING_APPROVAL',
      revision: 1,
      plannerVersion: PLANNER_VERSION,
      score: input.draft.candidates[0]?.score ?? null,
      explanation,
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
      allocations: {
        create: allocationCreates,
      },
    },
  })
}

const main = async () => {
  const count = parseSeedCount()
  console.log(`🌱 Starting seed with count=${count}...`)

  const hubIdByCode = new Map<string, string>()
  for (const hub of HUBS) {
    const record = await prisma.hub.upsert({
      where: { code: hub.code },
      update: {
        name: hub.name,
        region: hub.region,
        latitude: hub.latitude,
        longitude: hub.longitude,
      },
      create: hub,
    })
    hubIdByCode.set(record.code, record.id)
  }
  const hubIdForPlace = (place: string | null | undefined): string | null => {
    if (!place) return null
    const hub = HUBS.find((entry) => entry.name.toLowerCase() === place.trim().toLowerCase())
    return hub ? (hubIdByCode.get(hub.code) ?? null) : null
  }

  const fleet = buildFleet(count)
  const { shipments, bookings } = buildShipmentPlan(count, fleet)

  const seededTrucks = await runInChunks<SeedTruckSpec, SeededTruck>(fleet, 20, async (truck) => {
    const originHubId = hubIdForPlace(truck.origin)
    const destinationHubId = hubIdForPlace(truck.destination)
    const record = await prisma.truck.upsert({
      where: { truckNumber: truck.truckNumber },
      update: {
        version: 1,
        totalCapacity: truck.totalCapacity,
        status: truck.status,
        origin: truck.origin,
        destination: truck.destination,
        originHubId,
        destinationHubId,
        region: truck.region,
        latitude: truck.latitude,
        longitude: truck.longitude,
        temperatureZones: { deleteMany: {}, create: truck.temperatureZones },
      },
      create: {
        truckNumber: truck.truckNumber,
        version: 1,
        totalCapacity: truck.totalCapacity,
        status: truck.status,
        origin: truck.origin,
        destination: truck.destination,
        originHubId,
        destinationHubId,
        region: truck.region,
        latitude: truck.latitude,
        longitude: truck.longitude,
        temperatureZones: { create: truck.temperatureZones },
      },
    })
    return { ...truck, id: record.id }
  })
  const truckByNumber = new Map(seededTrucks.map((truck) => [truck.truckNumber, truck]))

  const seededShipments = await runInChunks<SeedShipmentSpec, SeededShipment>(shipments, 25, async (shipment) => {
    const originHubId = hubIdForPlace(shipment.origin)
    const destinationHubId = hubIdForPlace(shipment.destination)
    const record = await prisma.shipment.upsert({
      where: { reference: shipment.reference },
      update: {
        palletCount: shipment.palletCount,
        requiredMinTemp: shipment.requiredMinTemp,
        requiredMaxTemp: shipment.requiredMaxTemp,
        origin: shipment.origin,
        destination: shipment.destination,
        originHubId,
        destinationHubId,
        urgency: shipment.urgency,
        status: shipment.status,
        deliveryBy: shipment.deliveryBy,
      },
      create: { ...shipment, originHubId, destinationHubId },
    })
    return { ...shipment, id: record.id }
  })
  const shipmentByReference = new Map(seededShipments.map((shipment) => [shipment.reference, shipment]))

  const plannedBookings: PlannedBooking[] = bookings.map((booking) => {
    const shipment = mustGet(shipmentByReference, booking.reference, 'shipment')
    const truck = mustGet(truckByNumber, booking.truckNumber, 'truck')
    return {
      reference: booking.reference,
      shipmentId: shipment.id,
      truckId: truck.id,
      truckNumber: truck.truckNumber,
      palletCount: booking.palletCount,
      origin: booking.origin,
      destination: booking.destination,
    }
  })
  const seededBookings = await ensureConfirmedBookings(plannedBookings)
  const bookingByReference = new Map(seededBookings.map((booking) => [booking.reference, booking]))

  const planningTrucks = await buildPlanningTrucks(seededTrucks.map((truck) => truck.id))
  const planningTruckByNumber = new Map(planningTrucks.map((truck) => [truck.truckNumber, truck]))

  const booking1 = mustGet(bookingByReference, 'SHIP-SEED-1001', 'booking')
  const booking2 = mustGet(bookingByReference, 'SHIP-SEED-1002', 'booking')
  const ship1 = mustGet(shipmentByReference, 'SHIP-SEED-1001', 'shipment')
  const ship2 = mustGet(shipmentByReference, 'SHIP-SEED-1002', 'shipment')
  const truck1 = mustGet(truckByNumber, 'TRUCK-001', 'truck')
  const truck2 = mustGet(truckByNumber, 'TRUCK-002', 'truck')

  const coolingAffectedShipments = buildAffectedShipments(buildAffectedUnits(booking1, ship1))
  const breachAffectedShipments = buildAffectedShipments(buildAffectedUnits(booking2, ship2))

  await prisma.emergency.upsert({
    where: { id: SEED_IDS.emergencyCooling },
    update: {
      truckId: truck1.id,
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      status: 'PENDING_APPROVAL',
      description: 'Reefer compressor failure during the Dhaka to Chattogram leg.',
      observedTemp: -8.5,
      affectedShipments: coolingAffectedShipments as unknown as Prisma.InputJsonValue,
    },
    create: {
      id: SEED_IDS.emergencyCooling,
      truckId: truck1.id,
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      status: 'PENDING_APPROVAL',
      description: 'Reefer compressor failure during the Dhaka to Chattogram leg.',
      observedTemp: -8.5,
      affectedShipments: coolingAffectedShipments as unknown as Prisma.InputJsonValue,
      createdAt: SEED_TIMESTAMPS.emergencyCreatedAt,
    },
  })

  await prisma.emergency.upsert({
    where: { id: SEED_IDS.emergencyBreach },
    update: {
      truckId: truck2.id,
      type: 'TEMPERATURE_BREACH',
      severity: 'HIGH',
      status: 'PENDING_APPROVAL',
      description: 'Chilled zone drifted above the 8°C upper limit in transit.',
      observedTemp: 10.4,
      affectedShipments: breachAffectedShipments as unknown as Prisma.InputJsonValue,
    },
    create: {
      id: SEED_IDS.emergencyBreach,
      truckId: truck2.id,
      type: 'TEMPERATURE_BREACH',
      severity: 'HIGH',
      status: 'PENDING_APPROVAL',
      description: 'Chilled zone drifted above the 8°C upper limit in transit.',
      observedTemp: 10.4,
      affectedShipments: breachAffectedShipments as unknown as Prisma.InputJsonValue,
      createdAt: SEED_TIMESTAMPS.breachCreatedAt,
    },
  })

  const generatedEmergencies: GeneratedEmergencyScenario[] = []
  for (let index = 3; index <= count; index += 1) {
    const truck = mustGet(truckByNumber, truckNumberForIndex(index), 'truck')
    const reference = generatedBookingReference(index)
    const booking = mustGet(bookingByReference, reference, 'booking')
    const shipment = mustGet(shipmentByReference, reference, 'shipment')
    const zone = truck.temperatureZones[0]
    if (!zone) {
      throw new Error(`Missing temperature zone for ${truck.truckNumber}.`)
    }
    const type = generatedEmergencyTypeForIndex(index)
    const severity = EMERGENCY_SEVERITY[type]
    const observedTemp =
      type === 'COOLING_FAILURE'
        ? Number((zone.maxTemp + 5.5).toFixed(2))
        : type === 'TEMPERATURE_BREACH'
          ? Number((zone.maxTemp + 3.2).toFixed(2))
          : null
    const description =
      type === 'COOLING_FAILURE'
        ? `Reefer compressor failure reported for ${truck.truckNumber} during the ${truck.origin} to ${truck.destination} leg.`
        : type === 'TEMPERATURE_BREACH'
          ? `Temperature drift above the safe range in ${truck.truckNumber} during the ${truck.origin} to ${truck.destination} leg.`
          : type === 'BREAKDOWN'
            ? `Vehicle breakdown reported for ${truck.truckNumber} on the ${truck.origin} to ${truck.destination} leg.`
            : `Route delay reported for ${truck.truckNumber} on the ${truck.origin} to ${truck.destination} leg.`
    generatedEmergencies.push({
      truck,
      booking,
      shipment,
      emergencyId: seedUuidFromKey(`emergency:${truck.truckNumber}`),
      type,
      severity,
      observedTemp,
      description,
      createdAt: new Date(SEED_BASE_TIME + (24 + index) * 3_600_000),
      affectedShipments: buildAffectedShipments(buildAffectedUnits(booking, shipment)),
    })
  }

  await runInChunks(generatedEmergencies, 25, (scenario) =>
    prisma.emergency.upsert({
      where: { id: scenario.emergencyId },
      update: {
        truckId: scenario.truck.id,
        type: scenario.type,
        severity: scenario.severity,
        status: 'PENDING_APPROVAL',
        description: scenario.description,
        observedTemp: scenario.observedTemp,
        affectedShipments: scenario.affectedShipments as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: scenario.emergencyId,
        truckId: scenario.truck.id,
        type: scenario.type,
        severity: scenario.severity,
        status: 'PENDING_APPROVAL',
        description: scenario.description,
        observedTemp: scenario.observedTemp,
        affectedShipments: scenario.affectedShipments as unknown as Prisma.InputJsonValue,
        createdAt: scenario.createdAt,
      },
    }),
  )

  const truck1Planning = mustGet(planningTruckByNumber, 'TRUCK-001', 'planning truck')
  const coolingUnits = buildAffectedUnits(booking1, ship1)
  const coolingDraft = buildRescuePlanDraft({
    affectedTruck: truck1Planning,
    affectedUnits: coolingUnits,
    candidateTrucks: planningTrucks,
  })
  const coolingAssistant = localTriageAssistant.assist({
    draft: coolingDraft,
    emergency: { type: 'COOLING_FAILURE', severity: 'CRITICAL', observedTemp: -8.5 },
  })
  await seedRescuePlan({
    id: SEED_IDS.rescuePlan,
    emergencyId: SEED_IDS.emergencyCooling,
    draft: coolingDraft,
    assistant: coolingAssistant,
  })

  const generatedPlanReferences: SeedPlanSummary[] = []

  const truck2Planning = mustGet(planningTruckByNumber, 'TRUCK-002', 'planning truck')
  const breachUnits = buildAffectedUnits(booking2, ship2)
  const breachDraft = buildRescuePlanDraft({
    affectedTruck: truck2Planning,
    affectedUnits: breachUnits,
    candidateTrucks: planningTrucks,
  })
  const breachAssistant = localTriageAssistant.assist({
    draft: breachDraft,
    emergency: { type: 'TEMPERATURE_BREACH', severity: 'HIGH', observedTemp: 10.4 },
  })
  const breachPlanCreatedAt = new Date(SEED_TIMESTAMPS.breachCreatedAt.getTime() + 5 * 60_000)
  await seedRescuePlan({
    id: SEED_IDS.rescuePlanBreach,
    emergencyId: SEED_IDS.emergencyBreach,
    draft: breachDraft,
    assistant: breachAssistant,
    createdAt: breachPlanCreatedAt,
  })
  generatedPlanReferences.push({
    planId: SEED_IDS.rescuePlanBreach,
    emergencyId: SEED_IDS.emergencyBreach,
    key: 'breach',
    complete: breachDraft.complete,
    totalAffectedPallets: breachDraft.totalAffectedPallets,
    coveredPallets: breachDraft.coveredPallets,
    candidateCount: breachDraft.candidates.length,
    rejectedCandidateCount: breachDraft.rejectedCandidates.length,
    createdAt: breachPlanCreatedAt,
  })

  const candidatePool = planningTrucks.slice(0, Math.min(planningTrucks.length, SEED_PLAN_CANDIDATE_POOL_SIZE))
  const generatedPlans: Array<{
    id: string
    emergencyId: string
    draft: RescuePlanDraft
    assistant: TriageAssistantResult
    createdAt: Date
  }> = []
  for (const scenario of generatedEmergencies) {
    const affectedTruck = mustGet(planningTruckByNumber, scenario.truck.truckNumber, 'planning truck')
    const units = buildAffectedUnits(scenario.booking, scenario.shipment)
    const draft = buildRescuePlanDraft({
      affectedTruck,
      affectedUnits: units,
      candidateTrucks: candidatePool,
    })
    if (candidatePool.length < planningTrucks.length) {
      draft.limitations = [
        ...draft.limitations,
        `Seed plan snapshot evaluated the first ${candidatePool.length} trucks; live generation evaluates the full fleet.`,
      ]
    }
    const assistant = localTriageAssistant.assist({
      draft,
      emergency: { type: scenario.type, severity: scenario.severity, observedTemp: scenario.observedTemp },
    })
    const planId = seedUuidFromKey(`rescue-plan:${scenario.truck.truckNumber}`)
    const createdAt = new Date(scenario.createdAt.getTime() + 5 * 60_000)
    generatedPlans.push({
      id: planId,
      emergencyId: scenario.emergencyId,
      draft,
      assistant,
      createdAt,
    })
    generatedPlanReferences.push({
      planId,
      emergencyId: scenario.emergencyId,
      key: scenario.truck.truckNumber,
      complete: draft.complete,
      totalAffectedPallets: draft.totalAffectedPallets,
      coveredPallets: draft.coveredPallets,
      candidateCount: draft.candidates.length,
      rejectedCandidateCount: draft.rejectedCandidates.length,
      createdAt,
    })
  }
  await runInChunks(generatedPlans, 20, (plan) =>
    seedRescuePlan({
      id: plan.id,
      emergencyId: plan.emergencyId,
      draft: plan.draft,
      assistant: plan.assistant,
      createdAt: plan.createdAt,
    }),
  )

  await prisma.telemetryReading.upsert({
    where: { id: SEED_IDS.telemetryBreach },
    update: {
      truckId: truck2.id,
      observedTemp: 10.4,
      recordedAt: SEED_TIMESTAMPS.breachCreatedAt,
      source: 'seed-sensor',
      breach: true,
      emergencyId: SEED_IDS.emergencyBreach,
    },
    create: {
      id: SEED_IDS.telemetryBreach,
      truckId: truck2.id,
      observedTemp: 10.4,
      recordedAt: SEED_TIMESTAMPS.breachCreatedAt,
      source: 'seed-sensor',
      breach: true,
      emergencyId: SEED_IDS.emergencyBreach,
      createdAt: SEED_TIMESTAMPS.breachCreatedAt,
    },
  })

  const benignTelemetry = fleet
    .filter((truck) => truck.index !== 2)
    .map((truck) => {
      const zone = truck.temperatureZones[0]
      if (!zone) {
        throw new Error(`Missing temperature zone for ${truck.truckNumber}.`)
      }
      const recordedAt = new Date(SEED_BASE_TIME + (24 * 60 + truck.index) * 60_000)
      return {
        id: seedUuidFromKey(`telemetry:${truck.truckNumber}`),
        truckId: mustGet(truckByNumber, truck.truckNumber, 'truck').id,
        observedTemp: Number(((zone.minTemp + zone.maxTemp) / 2).toFixed(2)),
        recordedAt,
        createdAt: recordedAt,
      }
    })
  await runInChunks(benignTelemetry, 25, (reading) =>
    prisma.telemetryReading.upsert({
      where: { id: reading.id },
      update: {
        truckId: reading.truckId,
        observedTemp: reading.observedTemp,
        recordedAt: reading.recordedAt,
        source: 'seed-sensor',
        breach: false,
        emergencyId: null,
      },
      create: {
        id: reading.id,
        truckId: reading.truckId,
        observedTemp: reading.observedTemp,
        recordedAt: reading.recordedAt,
        source: 'seed-sensor',
        breach: false,
        createdAt: reading.createdAt,
      },
    }),
  )

  const idempotencyExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const idempotencyRecords = seededBookings.map((booking, index) => {
    const shipment = mustGet(shipmentByReference, booking.reference, 'shipment')
    return {
      key: `seed-booking-${booking.reference}`,
      requestHash: hashRequest({
        shipment: {
          reference: shipment.reference,
          palletCount: shipment.palletCount,
          requiredMinTemp: shipment.requiredMinTemp,
          requiredMaxTemp: shipment.requiredMaxTemp,
          origin: shipment.origin,
          destination: shipment.destination,
          urgency: shipment.urgency,
          deliveryBy: shipment.deliveryBy.toISOString(),
        },
      }),
      response: {
        bookingId: booking.bookingId,
        shipmentId: booking.shipmentId,
        status: 'CONFIRMED',
        allocations: [
          {
            truckId: booking.truckId,
            truckNumber: booking.truckNumber,
            palletCount: booking.palletCount,
          },
        ],
        totalAllocated: booking.palletCount,
      } as unknown as Prisma.InputJsonValue,
      createdAt:
        booking.reference === 'SHIP-SEED-1001'
          ? SEED_TIMESTAMPS.idempotencyCreatedAt
          : new Date(SEED_BASE_TIME + index * 60_000),
    }
  })
  await runInChunks(idempotencyRecords, 25, (record) =>
    prisma.idempotencyRecord.upsert({
      where: { scope_key: { scope: 'BOOKING', key: record.key } },
      update: {
        requestHash: record.requestHash,
        status: 'COMPLETED',
        response: record.response,
        statusCode: 201,
        expiresAt: idempotencyExpiresAt,
      },
      create: {
        scope: 'BOOKING',
        key: record.key,
        requestHash: record.requestHash,
        status: 'COMPLETED',
        response: record.response,
        statusCode: 201,
        expiresAt: idempotencyExpiresAt,
        createdAt: record.createdAt,
      },
    }),
  )

  let auditIndex = 1
  for (const [fleetIndex, truck] of CURATED_FLEET.entries()) {
    const record = mustGet(truckByNumber, truck.truckNumber, 'truck')
    await seedLegacyAudit(auditIndex++, {
      actor: 'system',
      action: 'TRUCK_CREATED',
      entityType: 'TRUCK',
      entityId: record.id,
      metadata: { truckNumber: truck.truckNumber, totalCapacity: truck.totalCapacity },
      createdAt: new Date(`2026-12-16T0${fleetIndex + 1}:00:00.000Z`),
    })
  }
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'BOOKING_CREATED',
    entityType: 'BOOKING',
    entityId: booking1.bookingId,
    metadata: { shipmentReference: 'SHIP-SEED-1001', totalAllocated: 8 },
    createdAt: new Date('2026-12-16T07:10:00.000Z'),
  })
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'ALLOCATION_CREATED',
    entityType: 'BOOKING_ALLOCATION',
    entityId: booking1.allocationId,
    metadata: { truckNumber: 'TRUCK-001', palletCount: 8 },
    createdAt: new Date('2026-12-16T07:10:05.000Z'),
  })
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'BOOKING_CREATED',
    entityType: 'BOOKING',
    entityId: booking2.bookingId,
    metadata: { shipmentReference: 'SHIP-SEED-1002', totalAllocated: 4 },
    createdAt: new Date('2026-12-16T07:25:00.000Z'),
  })
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'EMERGENCY_CREATED',
    entityType: 'EMERGENCY',
    entityId: SEED_IDS.emergencyCooling,
    metadata: {
      truckNumber: 'TRUCK-001',
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      affectedShipmentCount: 1,
      affectedPallets: 8,
    },
    createdAt: SEED_TIMESTAMPS.emergencyCreatedAt,
  })
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'TRUCK_STATUS_CHANGED',
    entityType: 'TRUCK',
    entityId: truck1.id,
    metadata: { from: 'AVAILABLE', to: 'OUT_OF_SERVICE', reason: 'COOLING_FAILURE' },
    createdAt: SEED_TIMESTAMPS.emergencyCreatedAt,
  })
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'EMERGENCY_CREATED',
    entityType: 'EMERGENCY',
    entityId: SEED_IDS.emergencyBreach,
    metadata: {
      truckNumber: 'TRUCK-002',
      type: 'TEMPERATURE_BREACH',
      severity: 'HIGH',
      affectedShipmentCount: 1,
      affectedPallets: 4,
    },
    createdAt: SEED_TIMESTAMPS.breachCreatedAt,
  })
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'TRUCK_STATUS_CHANGED',
    entityType: 'TRUCK',
    entityId: truck2.id,
    metadata: { from: 'AVAILABLE', to: 'MAINTENANCE', reason: 'TEMPERATURE_BREACH' },
    createdAt: SEED_TIMESTAMPS.breachCreatedAt,
  })
  await seedLegacyAudit(auditIndex++, {
    actor: 'system',
    action: 'RESCUE_PLAN_GENERATED',
    entityType: 'RESCUE_PLAN',
    entityId: SEED_IDS.rescuePlan,
    metadata: {
      emergencyId: SEED_IDS.emergencyCooling,
      complete: coolingDraft.complete,
      totalAffectedPallets: coolingDraft.totalAffectedPallets,
      coveredPallets: coolingDraft.coveredPallets,
      candidateCount: coolingDraft.candidates.length,
      rejectedCandidateCount: coolingDraft.rejectedCandidates.length,
      plannerVersion: PLANNER_VERSION,
      triageAssistantVersion: TRIAGE_ASSISTANT_VERSION,
    },
    createdAt: new Date('2026-12-17T08:45:00.000Z'),
  })

  const generatedAudits: SeedAuditRecord[] = []
  const addGeneratedAudit = (key: string, entry: Omit<SeedAuditRecord, 'id' | 'actor'> & { actor?: string }): void => {
    generatedAudits.push({
      id: seedUuidFromKey(`audit:${key}`),
      actor: entry.actor ?? 'system',
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      metadata: entry.metadata,
      createdAt: entry.createdAt,
    })
  }

  for (const truck of fleet) {
    if (truck.index < 6) continue
    const record = mustGet(truckByNumber, truck.truckNumber, 'truck')
    addGeneratedAudit(`truck-created:${truck.truckNumber}`, {
      action: 'TRUCK_CREATED',
      entityType: 'TRUCK',
      entityId: record.id,
      metadata: { truckNumber: truck.truckNumber, totalCapacity: truck.totalCapacity },
      createdAt: new Date(SEED_BASE_TIME + truck.index * 60_000),
    })
  }

  for (const truck of fleet) {
    if (truck.index < 3) continue
    const reference = generatedBookingReference(truck.index)
    const booking = mustGet(bookingByReference, reference, 'booking')
    const bookingCreatedAt = new Date(SEED_BASE_TIME + (2 * truck.index - 1) * 60_000)
    addGeneratedAudit(`booking-created:${reference}`, {
      action: 'BOOKING_CREATED',
      entityType: 'BOOKING',
      entityId: booking.bookingId,
      metadata: { shipmentReference: reference, totalAllocated: booking.palletCount },
      createdAt: bookingCreatedAt,
    })
    addGeneratedAudit(`allocation-created:${reference}`, {
      action: 'ALLOCATION_CREATED',
      entityType: 'BOOKING_ALLOCATION',
      entityId: booking.allocationId,
      metadata: { truckNumber: booking.truckNumber, palletCount: booking.palletCount },
      createdAt: new Date(bookingCreatedAt.getTime() + 5_000),
    })
  }

  for (const scenario of generatedEmergencies) {
    addGeneratedAudit(`emergency-created:${scenario.truck.truckNumber}`, {
      action: 'EMERGENCY_CREATED',
      entityType: 'EMERGENCY',
      entityId: scenario.emergencyId,
      metadata: {
        truckNumber: scenario.truck.truckNumber,
        type: scenario.type,
        severity: scenario.severity,
        affectedShipmentCount: scenario.affectedShipments.length,
        affectedPallets: scenario.booking.palletCount,
      },
      createdAt: scenario.createdAt,
    })
    if (scenario.type !== 'DELAY') {
      addGeneratedAudit(`truck-status:${scenario.truck.truckNumber}`, {
        action: 'TRUCK_STATUS_CHANGED',
        entityType: 'TRUCK',
        entityId: scenario.truck.id,
        metadata: {
          from: 'AVAILABLE',
          to: statusForEmergencyType(scenario.type),
          reason: scenario.type,
        },
        createdAt: scenario.createdAt,
      })
    }
  }

  addGeneratedAudit('emergency-status:breach', {
    action: 'EMERGENCY_STATUS_CHANGED',
    entityType: 'EMERGENCY',
    entityId: SEED_IDS.emergencyBreach,
    metadata: {
      from: 'DETECTED',
      to: 'PENDING_APPROVAL',
      rescuePlanId: SEED_IDS.rescuePlanBreach,
    },
    createdAt: breachPlanCreatedAt,
  })

  for (const summary of generatedPlanReferences) {
    addGeneratedAudit(`rescue-plan-generated:${summary.key}`, {
      action: 'RESCUE_PLAN_GENERATED',
      entityType: 'RESCUE_PLAN',
      entityId: summary.planId,
      metadata: {
        emergencyId: summary.emergencyId,
        complete: summary.complete,
        totalAffectedPallets: summary.totalAffectedPallets,
        coveredPallets: summary.coveredPallets,
        candidateCount: summary.candidateCount,
        rejectedCandidateCount: summary.rejectedCandidateCount,
        plannerVersion: PLANNER_VERSION,
        triageAssistantVersion: TRIAGE_ASSISTANT_VERSION,
      },
      createdAt: summary.createdAt,
    })
  }

  for (let start = 0; start < generatedAudits.length; start += 1_000) {
    const chunk = generatedAudits.slice(start, start + 1_000)
    await prisma.auditLog.createMany({ data: chunk, skipDuplicates: true })
  }

  const [
    truckCount,
    hubCount,
    shipmentCount,
    bookingCount,
    allocationCount,
    emergencyCount,
    planCount,
    rescueAllocationCount,
    telemetryCount,
    auditCount,
    idempotencyCount,
  ] = await Promise.all([
    prisma.truck.count(),
    prisma.hub.count(),
    prisma.shipment.count(),
    prisma.booking.count(),
    prisma.bookingAllocation.count(),
    prisma.emergency.count(),
    prisma.rescuePlan.count(),
    prisma.rescueAllocation.count(),
    prisma.telemetryReading.count(),
    prisma.auditLog.count(),
    prisma.idempotencyRecord.count(),
  ])

  console.log(
    `🌱 Seed complete for count=${count}: ${truckCount} trucks, ${hubCount} hubs, ${shipmentCount} shipments, ${bookingCount} bookings, ${allocationCount} booking allocations, ${emergencyCount} emergencies, ${planCount} rescue plans, ${rescueAllocationCount} rescue allocations, ${telemetryCount} telemetry readings, ${auditCount} audit logs, ${idempotencyCount} idempotency records.`,
  )
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
