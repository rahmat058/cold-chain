import type { Prisma } from '@prisma/client'
import { prisma } from '../bootstrap/database.js'
import { buildRescuePlanDraft } from '../features/rescue/rescue.planner.js'
import { TRIAGE_ASSISTANT_VERSION, localTriageAssistant } from '../features/rescue/rescue.triage.js'
import type { AffectedCargoUnit, AffectedShipmentSnapshot, PlanningTruck } from '../features/rescue/rescue.types.js'
import { getTruckAllocatedPallets } from '../shared/capacity.js'
import { hashRequest } from '../shared/idempotency.js'
import { toNumber, toRequiredNumber } from '../shared/numbers.js'
import { compareStableStrings } from '../shared/routing.js'

const SEED_TIMESTAMPS = {
  truckUpdatedAt: new Date('2026-12-17T08:00:00.000Z'),
  emergencyCreatedAt: new Date('2026-12-17T08:40:00.000Z'),
  breachCreatedAt: new Date('2026-12-17T09:15:00.000Z'),
  idempotencyCreatedAt: new Date('2026-12-16T07:10:00.000Z'),
}

const SEED_IDS = {
  emergencyCooling: 'a1111111-1111-4111-8111-111111111111',
  emergencyBreach: 'a2222222-2222-4222-8222-222222222222',
  rescuePlan: 'b1111111-1111-4111-8111-111111111111',
  telemetryBreach: 'c1111111-1111-4111-8111-111111111111',
  auditPrefix: 'd0000001-0000-4000-8000-000000000',
} as const

const hubs = [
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
]

const fleet = [
  {
    truckNumber: 'TRUCK-001',
    totalCapacity: 10,
    status: 'OUT_OF_SERVICE' as const,
    origin: 'Dhaka',
    destination: 'Chattogram',
    region: 'Dhaka Division',
    latitude: 23.8103,
    longitude: 90.4125,
    temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  },
  {
    truckNumber: 'TRUCK-002',
    totalCapacity: 8,
    status: 'MAINTENANCE' as const,
    origin: 'Dhaka',
    destination: 'Chattogram',
    region: 'Dhaka Division',
    latitude: 23.6238,
    longitude: 90.4992,
    temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
  },
  {
    truckNumber: 'TRUCK-003',
    totalCapacity: 12,
    status: 'AVAILABLE' as const,
    origin: 'Dhaka',
    destination: 'Chattogram',
    region: 'Chattogram Division',
    latitude: 23.4607,
    longitude: 91.1809,
    temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  },
  {
    truckNumber: 'TRUCK-004',
    totalCapacity: 10,
    status: 'AVAILABLE' as const,
    origin: 'Dhaka',
    destination: 'Sylhet',
    region: 'Sylhet Division',
    latitude: 24.8949,
    longitude: 91.8687,
    temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
  },
  {
    truckNumber: 'TRUCK-005',
    totalCapacity: 8,
    status: 'MAINTENANCE' as const,
    origin: 'Dhaka',
    destination: 'Khulna',
    region: 'Khulna Division',
    latitude: 22.8456,
    longitude: 89.5403,
    temperatureZones: [{ minTemp: -22, maxTemp: -18 }],
  },
]

const shipments = [
  {
    reference: 'SHIP-SEED-1001',
    palletCount: 8,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Chattogram',
    urgency: 'HIGH' as const,
    status: 'BOOKED' as const,
    deliveryBy: new Date('2026-12-26T12:00:00.000Z'),
  },
  {
    reference: 'SHIP-SEED-1002',
    palletCount: 4,
    requiredMinTemp: 2,
    requiredMaxTemp: 8,
    origin: 'Dhaka',
    destination: 'Chattogram',
    urgency: 'MEDIUM' as const,
    status: 'BOOKED' as const,
    deliveryBy: new Date('2026-12-24T16:30:00.000Z'),
  },
  {
    reference: 'SHIP-SEED-1003',
    palletCount: 6,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Khulna',
    urgency: 'HIGH' as const,
    status: 'DRAFT' as const,
    deliveryBy: new Date('2026-12-27T09:00:00.000Z'),
  },
]

const ensureConfirmedBooking = async (
  shipmentId: string,
  truckId: string,
  palletCount: number,
): Promise<{ bookingId: string; allocationId: string }> => {
  let booking = await prisma.booking.findFirst({
    where: { shipmentId, status: 'CONFIRMED' },
    include: { allocations: true },
  })

  if (!booking) {
    booking = await prisma.booking.create({
      data: {
        shipmentId,
        status: 'CONFIRMED',
        allocations: { create: [{ truckId, palletCount }] },
      },
      include: { allocations: true },
    })
  }

  let allocation = booking.allocations.find((entry) => entry.truckId === truckId && entry.status === 'ACTIVE')
  if (!allocation) {
    allocation = await prisma.bookingAllocation.create({
      data: { bookingId: booking.id, truckId, palletCount, status: 'ACTIVE' },
    })
  } else if (allocation.palletCount !== palletCount) {
    allocation = await prisma.bookingAllocation.update({
      where: { id: allocation.id },
      data: { palletCount },
    })
  }

  return { bookingId: booking.id, allocationId: allocation.id }
}

const seedAudit = async (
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
  const id = `${SEED_IDS.auditPrefix}${String(index).padStart(3, '0')}`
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

type TruckWithZones = Prisma.TruckGetPayload<{ include: { temperatureZones: true } }>

const activeAllocationsOnTruck = (truckId: string) =>
  prisma.bookingAllocation.findMany({
    where: {
      truckId,
      status: 'ACTIVE',
      booking: { status: { in: ['CONFIRMED', 'DISRUPTED'] } },
    },
    include: { booking: { include: { shipment: true } } },
    orderBy: { id: 'asc' },
  })

type ActiveAllocationWithShipment = Awaited<ReturnType<typeof activeAllocationsOnTruck>>[number]

const buildAffectedShipmentSnapshot = (allocations: ActiveAllocationWithShipment[]): AffectedShipmentSnapshot[] => {
  const grouped = new Map<string, AffectedShipmentSnapshot>()
  for (const allocation of allocations) {
    const shipment = allocation.booking.shipment
    const existing = grouped.get(shipment.id)
    if (existing) {
      existing.affectedPallets += allocation.palletCount
      continue
    }
    grouped.set(shipment.id, {
      shipmentId: shipment.id,
      shipmentReference: shipment.reference,
      affectedPallets: allocation.palletCount,
      requiredMinTemp: toRequiredNumber(shipment.requiredMinTemp),
      requiredMaxTemp: toRequiredNumber(shipment.requiredMaxTemp),
    })
  }
  return [...grouped.values()].sort((a, b) => compareStableStrings(a.shipmentReference, b.shipmentReference))
}

const buildPlanningTruck = async (truck: TruckWithZones): Promise<PlanningTruck> => {
  const allocatedPallets = await getTruckAllocatedPallets(prisma, truck.id)
  return {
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
    availablePallets: Math.max(0, truck.totalCapacity - allocatedPallets),
  }
}

const main = async () => {
  const hubIdByCode = new Map<string, string>()
  for (const hub of hubs) {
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
    const hub = hubs.find((entry) => entry.name.toLowerCase() === place.trim().toLowerCase())
    return hub ? (hubIdByCode.get(hub.code) ?? null) : null
  }

  for (const truck of fleet) {
    const originHubId = hubIdForPlace(truck.origin)
    const destinationHubId = hubIdForPlace(truck.destination)
    await prisma.truck.upsert({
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
  }

  const seededShipments = new Map<string, { id: string }>()
  for (const shipment of shipments) {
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
    seededShipments.set(shipment.reference, record)
  }

  const truck1 = await prisma.truck.findUniqueOrThrow({ where: { truckNumber: 'TRUCK-001' } })
  const truck2 = await prisma.truck.findUniqueOrThrow({ where: { truckNumber: 'TRUCK-002' } })
  const ship1 = seededShipments.get('SHIP-SEED-1001')
  const ship2 = seededShipments.get('SHIP-SEED-1002')

  if (!ship1 || !ship2) {
    throw new Error('Seed shipments were not created.')
  }

  const booking1 = await ensureConfirmedBooking(ship1.id, truck1.id, 8)
  const booking2 = await ensureConfirmedBooking(ship2.id, truck2.id, 4)

  const truck1ActiveAllocations = await activeAllocationsOnTruck(truck1.id)
  const truck2ActiveAllocations = await activeAllocationsOnTruck(truck2.id)
  const coolingAffectedShipments = buildAffectedShipmentSnapshot(truck1ActiveAllocations)
  const breachAffectedShipments = buildAffectedShipmentSnapshot(truck2ActiveAllocations)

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
      status: 'DETECTED',
      description: 'Chilled zone drifted above the 8°C upper limit in transit.',
      observedTemp: 10.4,
      affectedShipments: breachAffectedShipments as unknown as Prisma.InputJsonValue,
    },
    create: {
      id: SEED_IDS.emergencyBreach,
      truckId: truck2.id,
      type: 'TEMPERATURE_BREACH',
      severity: 'HIGH',
      status: 'DETECTED',
      description: 'Chilled zone drifted above the 8°C upper limit in transit.',
      observedTemp: 10.4,
      affectedShipments: breachAffectedShipments as unknown as Prisma.InputJsonValue,
      createdAt: SEED_TIMESTAMPS.breachCreatedAt,
    },
  })

  const allTrucks = await prisma.truck.findMany({
    include: { temperatureZones: true },
    orderBy: { id: 'asc' },
  })
  const planningTrucks = await Promise.all(allTrucks.map(buildPlanningTruck))
  const affectedTruck = planningTrucks.find((truck) => truck.id === truck1.id)
  if (!affectedTruck) {
    throw new Error('Affected seed truck was not found.')
  }

  const affectedUnits: AffectedCargoUnit[] = truck1ActiveAllocations.map((allocation) => ({
    sourceAllocationId: allocation.id,
    shipmentId: allocation.booking.shipment.id,
    shipmentReference: allocation.booking.shipment.reference,
    palletCount: allocation.palletCount,
    requiredMinTemp: toRequiredNumber(allocation.booking.shipment.requiredMinTemp),
    requiredMaxTemp: toRequiredNumber(allocation.booking.shipment.requiredMaxTemp),
    origin: allocation.booking.shipment.origin,
    destination: allocation.booking.shipment.destination,
  }))

  const draft = buildRescuePlanDraft({
    affectedTruck,
    affectedUnits,
    candidateTrucks: planningTrucks,
  })
  const assistant = localTriageAssistant.assist({
    draft,
    emergency: { type: 'COOLING_FAILURE', severity: 'CRITICAL', observedTemp: -8.5 },
  })

  const explanation = {
    complete: draft.complete,
    totalAffectedPallets: draft.totalAffectedPallets,
    coveredPallets: draft.coveredPallets,
    candidates: draft.candidates,
    rejectedCandidates: draft.rejectedCandidates,
    limitations: draft.limitations,
    affectedShipments: draft.affectedShipments,
    assistant,
  } as unknown as Prisma.InputJsonValue

  await prisma.rescuePlan.upsert({
    where: { id: SEED_IDS.rescuePlan },
    update: {
      emergencyId: SEED_IDS.emergencyCooling,
      status: 'PENDING_APPROVAL',
      revision: 1,
      plannerVersion: 'heuristic-v1',
      score: draft.candidates[0]?.score ?? null,
      explanation,
      approvedBy: null,
      decisionReason: null,
      allocations: {
        deleteMany: {},
        create: draft.allocations.map((allocation) => ({
          truckId: allocation.truckId,
          shipmentId: allocation.shipmentId,
          palletCount: allocation.palletCount,
          status: 'PROPOSED',
          sourceAllocationId: allocation.sourceAllocationId,
        })),
      },
    },
    create: {
      id: SEED_IDS.rescuePlan,
      emergencyId: SEED_IDS.emergencyCooling,
      status: 'PENDING_APPROVAL',
      revision: 1,
      plannerVersion: 'heuristic-v1',
      score: draft.candidates[0]?.score ?? null,
      explanation,
      allocations: {
        create: draft.allocations.map((allocation) => ({
          truckId: allocation.truckId,
          shipmentId: allocation.shipmentId,
          palletCount: allocation.palletCount,
          status: 'PROPOSED',
          sourceAllocationId: allocation.sourceAllocationId,
        })),
      },
    },
  })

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

  const idempotencyRequest = {
    shipment: {
      reference: shipments[0]?.reference,
      palletCount: shipments[0]?.palletCount,
      requiredMinTemp: shipments[0]?.requiredMinTemp,
      requiredMaxTemp: shipments[0]?.requiredMaxTemp,
      origin: shipments[0]?.origin,
      destination: shipments[0]?.destination,
      urgency: shipments[0]?.urgency,
      deliveryBy: shipments[0]?.deliveryBy.toISOString(),
    },
  }
  const idempotencyResponse = {
    bookingId: booking1.bookingId,
    shipmentId: ship1.id,
    status: 'CONFIRMED',
    allocations: [{ truckId: truck1.id, truckNumber: truck1.truckNumber, palletCount: 8 }],
    totalAllocated: 8,
  } as unknown as Prisma.InputJsonValue
  const idempotencyExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  await prisma.idempotencyRecord.upsert({
    where: { scope_key: { scope: 'BOOKING', key: 'seed-booking-SHIP-SEED-1001' } },
    update: {
      requestHash: hashRequest(idempotencyRequest),
      status: 'COMPLETED',
      response: idempotencyResponse,
      statusCode: 201,
      expiresAt: idempotencyExpiresAt,
      createdAt: SEED_TIMESTAMPS.idempotencyCreatedAt,
    },
    create: {
      scope: 'BOOKING',
      key: 'seed-booking-SHIP-SEED-1001',
      requestHash: hashRequest(idempotencyRequest),
      status: 'COMPLETED',
      response: idempotencyResponse,
      statusCode: 201,
      expiresAt: idempotencyExpiresAt,
      createdAt: SEED_TIMESTAMPS.idempotencyCreatedAt,
    },
  })

  let auditIndex = 1
  for (const [fleetIndex, truck] of fleet.entries()) {
    const record = allTrucks.find((entry) => entry.truckNumber === truck.truckNumber)
    if (!record) continue
    await seedAudit(auditIndex++, {
      actor: 'system',
      action: 'TRUCK_CREATED',
      entityType: 'TRUCK',
      entityId: record.id,
      metadata: { truckNumber: truck.truckNumber, totalCapacity: truck.totalCapacity },
      createdAt: new Date(`2026-12-16T0${fleetIndex + 1}:00:00.000Z`),
    })
  }

  await seedAudit(auditIndex++, {
    actor: 'system',
    action: 'BOOKING_CREATED',
    entityType: 'BOOKING',
    entityId: booking1.bookingId,
    metadata: { shipmentReference: 'SHIP-SEED-1001', totalAllocated: 8 },
    createdAt: new Date('2026-12-16T07:10:00.000Z'),
  })
  await seedAudit(auditIndex++, {
    actor: 'system',
    action: 'ALLOCATION_CREATED',
    entityType: 'BOOKING_ALLOCATION',
    entityId: booking1.allocationId,
    metadata: { truckNumber: 'TRUCK-001', palletCount: 8 },
    createdAt: new Date('2026-12-16T07:10:05.000Z'),
  })
  await seedAudit(auditIndex++, {
    actor: 'system',
    action: 'BOOKING_CREATED',
    entityType: 'BOOKING',
    entityId: booking2.bookingId,
    metadata: { shipmentReference: 'SHIP-SEED-1002', totalAllocated: 4 },
    createdAt: new Date('2026-12-16T07:25:00.000Z'),
  })
  await seedAudit(auditIndex++, {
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
  await seedAudit(auditIndex++, {
    actor: 'system',
    action: 'TRUCK_STATUS_CHANGED',
    entityType: 'TRUCK',
    entityId: truck1.id,
    metadata: { from: 'AVAILABLE', to: 'OUT_OF_SERVICE', reason: 'COOLING_FAILURE' },
    createdAt: SEED_TIMESTAMPS.emergencyCreatedAt,
  })
  await seedAudit(auditIndex++, {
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
  await seedAudit(auditIndex++, {
    actor: 'system',
    action: 'TRUCK_STATUS_CHANGED',
    entityType: 'TRUCK',
    entityId: truck2.id,
    metadata: { from: 'AVAILABLE', to: 'MAINTENANCE', reason: 'TEMPERATURE_BREACH' },
    createdAt: SEED_TIMESTAMPS.breachCreatedAt,
  })
  await seedAudit(auditIndex++, {
    actor: 'system',
    action: 'RESCUE_PLAN_GENERATED',
    entityType: 'RESCUE_PLAN',
    entityId: SEED_IDS.rescuePlan,
    metadata: {
      emergencyId: SEED_IDS.emergencyCooling,
      complete: draft.complete,
      totalAffectedPallets: draft.totalAffectedPallets,
      coveredPallets: draft.coveredPallets,
      candidateCount: draft.candidates.length,
      rejectedCandidateCount: draft.rejectedCandidates.length,
      plannerVersion: 'heuristic-v1',
      triageAssistantVersion: TRIAGE_ASSISTANT_VERSION,
    },
    createdAt: new Date('2026-12-17T08:45:00.000Z'),
  })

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
    `Seed complete: ${truckCount} trucks, ${hubCount} hubs, ${shipmentCount} shipments, ${bookingCount} bookings, ${allocationCount} booking allocations, ${emergencyCount} emergencies, ${planCount} rescue plans, ${rescueAllocationCount} rescue allocations, ${telemetryCount} telemetry readings, ${auditCount} audit logs, ${idempotencyCount} idempotency records.`,
  )
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
